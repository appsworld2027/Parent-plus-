// G5b parent messages: in-app thread per connected child. The server decides the sender; the client only sends text. No delivered/read claims.
import { localParts } from '../classes/model';
export const MAX_BODY = 1000, MAX_REASON = 300;
export type Side = 'coach' | 'parent';
export type Msg = { id: string; sender: Side; body: string; created_at: string };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export const checkBody = (t: string): string | null => { const n = t.trim(); if (!n) return 'Write a message first.'; if (n.length > MAX_BODY) return `Keep the message to ${MAX_BODY} characters or fewer.`; return null; };
export const checkReason = (t: string): string | null => { const n = t.trim(); if (!n) return 'Tell us what happened.'; if (n.length > MAX_REASON) return `Keep the reason to ${MAX_REASON} characters or fewer.`; return null; };
export const stateLine = (blockedBy: Side | null, me: Side): string | null => !blockedBy ? null : blockedBy === me ? 'You blocked this conversation. Unblock it to send messages.' : 'This conversation is blocked.';
export const timeLabel = (iso: string, tz: string) => { const p = localParts(iso, tz); return `${p.date} ${p.time}`; };
type Done = { ok: true } | { ok: false; reason: string };
const fail = (reason: string) => ({ ok: false as const, reason });
async function call(c: RpcLike | null | undefined, fn: string, args: Record<string, unknown>, msg: string): Promise<Done> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc(fn, args); return r.error ? fail(msg) : { ok: true }; } catch { return fail(`${msg} Check the connection.`); }
}
export async function sendMessage(c: RpcLike | null | undefined, link: string, body: string): Promise<Done> { const bad = checkBody(body); if (bad) return fail(bad); return call(c, 'send_family_message', { target_link: link, body_in: body.trim() }, 'Could not send. The conversation may be blocked, the connection ended, or you sent too many messages this hour.'); }
export const blockThread = (c: RpcLike | null | undefined, link: string) => call(c, 'block_family_thread', { target_link: link }, 'Could not block the conversation.');
export const unblockThread = (c: RpcLike | null | undefined, link: string) => call(c, 'unblock_family_thread', { target_link: link }, 'Could not unblock. Only the side that blocked can unblock.');
export async function reportThread(c: RpcLike | null | undefined, link: string, reason: string): Promise<Done> { const bad = checkReason(reason); if (bad) return fail(bad); return call(c, 'report_family_thread', { target_link: link, reason_in: reason.trim() }, 'Could not send the report. Try again.'); }
