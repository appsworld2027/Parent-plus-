// S-39 service: calls the announcement RPCs (candidate 202612051320). Never reports success on an error; the server decides send-once and failed-only retry.
import { sayWhyNot } from '../shared/nameAnswers';
import { planAnnouncement, type AnnChild } from './announcementSend';
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export type Audience = { recipients: number; unconnected: { id: string; name: string }[]; children: AnnChild[] };
export type SendDone = { ok: true; announcementId: string; duplicate: boolean; recipients: number } | { ok: false; reason: string };
const fail = (reason: string) => ({ ok: false as const, reason });
const NONE = 'Not available right now.';
export async function loadAudience(c: RpcLike | null | undefined, batch: string): Promise<{ ok: true; audience: Audience } | { ok: false; reason: string }> {
  if (!c) return fail(NONE);
  try {
    const r = await c.rpc('announcement_audience', { target_batch: batch });
    if (r.error || !Array.isArray(r.data)) return fail('Could not load who will receive this. Nothing was sent.');
    const children = (r.data as { student_id: string; student_name: string; connected: boolean }[]).map(x => ({ id: x.student_id, name: x.student_name, connected: x.connected === true }));
    return { ok: true, audience: { recipients: children.filter(x => x.connected).length, unconnected: children.filter(x => !x.connected).map(x => ({ id: x.id, name: x.name })), children } };
  } catch { return fail('Could not load who will receive this. Check the connection. Nothing was sent.'); }
}
export async function sendBatchAnnouncement(c: RpcLike | null | undefined, batch: string, text: string, children: AnnChild[], key: string): Promise<SendDone> {
  const plan = planAnnouncement(text, children); if (!plan.ok) return fail(plan.reason);
  if (!c) return fail(NONE);
  try {
    const r = await c.rpc('send_batch_announcement', { target_batch: batch, message: plan.text, key_in: key });
    const row = Array.isArray(r.data) ? (r.data[0] as { announcement_id?: unknown; duplicate?: unknown; recipients?: unknown } | undefined) : undefined;
    if (r.error || typeof row?.announcement_id !== 'string') return fail((await sayWhyNot(c as never, r.error, { batch, student: null }, plan.text)) ?? 'Could not send. Your text is kept. Try again.');
    return { ok: true, announcementId: row.announcement_id, duplicate: row.duplicate === true, recipients: Number(row.recipients ?? 0) };
  } catch { return fail('Could not send. Your text is kept. Check the connection and try again.'); }
}
export async function retryFailedDeliveries(c: RpcLike | null | undefined, announcement: string): Promise<{ ok: true; requeued: number } | { ok: false; reason: string }> {
  if (!c) return fail(NONE);
  try {
    const r = await c.rpc('retry_failed_announcement', { announcement });
    if (r.error || typeof r.data !== 'number') return fail('Could not retry. Nothing was resent.');
    return { ok: true, requeued: r.data };
  } catch { return fail('Could not retry. Check the connection. Nothing was resent.'); }
}
// S-39 copy (P97): singular for exactly one recipient.
export const connectedGuardians = (n: number) => n === 1 ? '1 connected guardian' : `${n} connected guardians`;
