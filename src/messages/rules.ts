// G5b parent messages: in-app thread per connected child. The server decides the sender; the client only sends text. No delivered/read claims.
// The words are the library's (`t`: the V6 screen's own).
import { localParts } from '../classes/model';
import { shipped, type Words } from '../library';
import { asksForAnswer, sayOrdinary, wordsToAsk } from '../shared/nameAnswers';
export const MAX_BODY = 1000, MAX_REASON = 300;
export type Side = 'coach' | 'parent';
export type Msg = { id: string; sender: Side; body: string; created_at: string };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export const checkBody = (body: string, t: Words = shipped): string | null => { const n = body.trim(); if (!n) return t('conversation.write-first'); if (n.length > MAX_BODY) return t('conversation.message-too-long', { limit: MAX_BODY }); return null; };
export const checkReason = (reason: string, t: Words = shipped): string | null => { const n = reason.trim(); if (!n) return t('conversation.say-what-happened'); if (n.length > MAX_REASON) return t('conversation.reason-too-long', { limit: MAX_REASON }); return null; };
export const stateLine = (blockedBy: Side | null, me: Side, t: Words = shipped): string | null => !blockedBy ? null : t(blockedBy === me ? 'conversation.you-blocked' : 'conversation.is-blocked');
// S-38: a blocked thread allows no sends from either side; only the blocker unblocks.
export const canSendMessage = (blockedBy: Side | null): boolean => blockedBy === null;
export const timeLabel = (iso: string, tz: string) => { const p = localParts(iso, tz); return `${p.date} ${p.time}`; };
type Done = { ok: true } | { ok: false; reason: string; /** Words of the message the coach has to answer for first. */ ask?: string[] };
const fail = (reason: string) => ({ ok: false as const, reason });
const unconnected = (message: string, t: Words) => `${message} ${t('conversation.check-the-connection')}`;
async function call(c: RpcLike | null | undefined, fn: string, args: Record<string, unknown>, msg: string, t: Words): Promise<Done> {
  if (!c) return fail(t('shell.not-available'));
  try { const r = await c.rpc(fn, args); return r.error ? fail(msg) : { ok: true }; } catch { return fail(unconnected(msg, t)); }
}
// QA-DEF-2105: a send that never reached the server (device offline, or a fetch/network failure) says so; the block/limit copy is only for server refusals.
export const OFFLINE_SEND = shipped('conversation.offline-kept');
/** The database's refusal of a message that names another family's child (202612231940). It never says the name. */
export const NAMES_ANOTHER_CHILD = shipped('conversation.names-another-child');
// Read from the database's own words, whatever the library says.
export const namedAnother = (e: { message?: string } | null | undefined): boolean => !!e?.message?.startsWith('This message names another child');
const isNetworkFailure = (e: unknown) => /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(String((e as { message?: unknown } | null)?.message ?? e ?? ''));
export async function sendMessage(c: RpcLike | null | undefined, link: string, body: string, t: Words = shipped, ordinary: string[] = []): Promise<Done> {
  const bad = checkBody(body, t); if (bad) return fail(bad); if (!c) return fail(t('shell.not-available'));
  if (typeof navigator !== 'undefined' && navigator?.onLine === false) return fail(t('conversation.offline-kept'));
  try {
    await sayOrdinary(c, link, body.trim(), ordinary); const r = await c.rpc('send_family_message', { target_link: link, body_in: body.trim() });
    const ask = asksForAnswer(r.error) ? await wordsToAsk(c, { link }, body.trim()) : []; if (ask.length) return { ...fail(t('names.answer-first')), ask };
    return !r.error ? { ok: true } : fail(t(namedAnother(r.error) ? 'conversation.names-another-child' : isNetworkFailure(r.error) ? 'conversation.offline-kept' : 'conversation.not-sent')); }
  catch (e) { return fail(isNetworkFailure(e) ? t('conversation.offline-kept') : unconnected(t('conversation.not-sent'), t)); }
}
export const blockThread = (c: RpcLike | null | undefined, link: string, t: Words = shipped) => call(c, 'block_family_thread', { target_link: link }, t('conversation.not-blocked'), t);
export const unblockThread = (c: RpcLike | null | undefined, link: string, t: Words = shipped) => call(c, 'unblock_family_thread', { target_link: link }, t('conversation.not-unblocked'), t);
export type ReportDone = { ok: true; reference: string; duplicate: boolean } | { ok: false; reason: string };
export const newRequestKey = (): string => globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => { const r = Math.floor(Math.random() * 16); return (ch === 'x' ? r : (r & 3) | 8).toString(16); });
// DEF-B2 / MS-13, MS-14: receipt only after the report is stored; the same request key on a retry never stores it twice.
export async function reportThread(c: RpcLike | null | undefined, link: string, reason: string, requestKey: string = newRequestKey(), t: Words = shipped): Promise<ReportDone> {
  const bad = checkReason(reason, t); if (bad) return fail(bad);
  const retry = t('conversation.report-not-sent');
  if (!c) return fail(t('shell.not-available'));
  try {
    const r = await c.rpc('submit_family_thread_report', { target_link: link, reason_in: reason.trim(), request_key_in: requestKey });
    const first = Array.isArray(r.data) ? (r.data[0] as { reference?: unknown; duplicate?: unknown } | undefined) : undefined;
    if (r.error || typeof first?.reference !== 'string' || !first.reference) return fail(retry);
    return { ok: true, reference: first.reference, duplicate: first.duplicate === true };
  } catch { return fail(unconnected(retry, t)); }
}
