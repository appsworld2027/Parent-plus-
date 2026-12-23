// G5b parent messages: in-app thread per connected child. The server decides the sender; the client only sends text. No delivered/read claims.
import { localParts } from '../classes/model';
export const MAX_BODY = 1000, MAX_REASON = 300;
export type Side = 'coach' | 'parent';
export type Msg = { id: string; sender: Side; body: string; created_at: string };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export const checkBody = (t: string): string | null => { const n = t.trim(); if (!n) return 'Write a message first.'; if (n.length > MAX_BODY) return `Keep the message to ${MAX_BODY} characters or fewer.`; return null; };
export const checkReason = (t: string): string | null => { const n = t.trim(); if (!n) return 'Tell us what happened.'; if (n.length > MAX_REASON) return `Keep the reason to ${MAX_REASON} characters or fewer.`; return null; };
export const stateLine = (blockedBy: Side | null, me: Side): string | null => !blockedBy ? null : blockedBy === me ? 'You blocked this conversation. Unblock it to send messages.' : 'This conversation is blocked.';
// S-38: a blocked thread allows no sends from either side; only the blocker unblocks.
export const canSendMessage = (blockedBy: Side | null): boolean => blockedBy === null;
export const timeLabel = (iso: string, tz: string) => { const p = localParts(iso, tz); return `${p.date} ${p.time}`; };
type Done = { ok: true } | { ok: false; reason: string };
const fail = (reason: string) => ({ ok: false as const, reason });
async function call(c: RpcLike | null | undefined, fn: string, args: Record<string, unknown>, msg: string): Promise<Done> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc(fn, args); return r.error ? fail(msg) : { ok: true }; } catch { return fail(`${msg} Check the connection.`); }
}
// QA-DEF-2105: a send that never reached the server (device offline, or a fetch/network failure) says so; the block/limit copy is only for server refusals.
export const OFFLINE_SEND = 'You are offline. Your message is kept; nothing was sent. Try again when online.';
const SEND_REFUSED = 'Could not send. The conversation may be blocked, the connection ended, or you sent too many messages this hour.';
/** The database's refusal of a message that names another family's child (202612231940). It never says the name. */
export const NAMES_ANOTHER_CHILD = 'This message names another child. Take that name out. Nicknames are not detected, so please check.';
export const namedAnother = (e: { message?: string } | null | undefined): boolean => !!e?.message?.startsWith('This message names another child');
const isNetworkFailure = (e: unknown) => /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(String((e as { message?: unknown } | null)?.message ?? e ?? ''));
export async function sendMessage(c: RpcLike | null | undefined, link: string, body: string): Promise<Done> {
  const bad = checkBody(body); if (bad) return fail(bad); if (!c) return fail('Not available right now.');
  if (typeof navigator !== 'undefined' && navigator?.onLine === false) return fail(OFFLINE_SEND);
  try { const r = await c.rpc('send_family_message', { target_link: link, body_in: body.trim() }); return !r.error ? { ok: true } : fail(namedAnother(r.error) ? NAMES_ANOTHER_CHILD : isNetworkFailure(r.error) ? OFFLINE_SEND : SEND_REFUSED); }
  catch (e) { return fail(isNetworkFailure(e) ? OFFLINE_SEND : `${SEND_REFUSED} Check the connection.`); }
}
export const blockThread = (c: RpcLike | null | undefined, link: string) => call(c, 'block_family_thread', { target_link: link }, 'Could not block the conversation.');
export const unblockThread = (c: RpcLike | null | undefined, link: string) => call(c, 'unblock_family_thread', { target_link: link }, 'Could not unblock. Only the side that blocked can unblock.');
export type ReportDone = { ok: true; reference: string; duplicate: boolean } | { ok: false; reason: string };
export const newRequestKey = (): string => globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => { const r = Math.floor(Math.random() * 16); return (ch === 'x' ? r : (r & 3) | 8).toString(16); });
// DEF-B2 / MS-13, MS-14: receipt only after the report is stored; the same request key on a retry never stores it twice.
export async function reportThread(c: RpcLike | null | undefined, link: string, reason: string, requestKey: string = newRequestKey()): Promise<ReportDone> {
  const bad = checkReason(reason); if (bad) return fail(bad);
  const retry = 'Could not send the report. Your text is kept. Try again.';
  if (!c) return fail('Not available right now.');
  try {
    const r = await c.rpc('submit_family_thread_report', { target_link: link, reason_in: reason.trim(), request_key_in: requestKey });
    const first = Array.isArray(r.data) ? (r.data[0] as { reference?: unknown; duplicate?: unknown } | undefined) : undefined;
    if (r.error || typeof first?.reference !== 'string' || !first.reference) return fail(retry);
    return { ok: true, reference: first.reference, duplicate: first.duplicate === true };
  } catch { return fail(`${retry} Check the connection.`); }
}
