// What a class action writes. Each goes through an existing service or database function and its checks; nothing here reaches a family without the exact text the coach approved (V6-R-24).
import { refusalOf } from '../outbox/outbox';
import { answered } from './teachFacts';
import { seen } from '../shell/seen';
import { staleCode } from '../../auth/requestBudget';
import { asksForAnswer, sayOrdinary, tooMany, wordsToAsk } from '../../shared/nameAnswers';
import type { AgeBand } from '../../curriculum';
import { supabase } from '../../auth/client';
import { cancelClass, saveClass } from '../../classes/service';
import { cancelNote } from '../../classes/cancel';
import { withStatus } from '../../classes/holiday';
import { localParts } from '../../classes/model';
import { changeNotice, type Children } from '../../classes/scheduleNotice';
import { noticeKey } from '../../classes/unwell';
import type { AppTextKey, Words } from '../../library';
import { notifyFamilies } from '../../today/pushNotify';
import { Left, always } from '../../ui/v6/still';
import { v6Date } from '../../ui/v6/dates';
import type { OneClass } from './model';

async function rpc(name: string, args: Record<string, unknown>) {
  if (!supabase) throw new Error('Client unavailable');
  const r = await supabase.rpc(name, args); if (r.error) throw r.error; return r.data as unknown;
}
/** Nobody can say yet whether a change was saved: its answer got lost, and the class cannot be read. */
export class NotKnown extends Error {}
/** Why a write was refused, as a line of the library. */
export function problem(e: unknown): AppTextKey {
  if (e instanceof NotKnown) return 'classes.not-known'; const code = String((e as { code?: unknown } | null)?.code ?? '');
  if (tooMany(e)) return 'classes.too-many-messages'; if (asksForAnswer(e)) return 'names.answer-first'; if (/cannot name a child/.test(String((e as { message?: unknown } | null)?.message ?? ''))) return 'classes.names-a-child';
  return code === '42501' ? 'classes.not-allowed' : ['P0409', '40001', '22023'].includes(code) ? 'classes.changed-meanwhile' : code === '23505' ? 'classes.same-time' : 'classes.not-saved';
}
export const when = (iso: string, tz: string) => `${v6Date(iso, { timeZone: tz, year: false })} at ${localParts(iso, tz).time}`;

/** The exact words families get; `t`: the library as this screen shows it. Health details are left out by the shared rule (S-33). */
export function cancelWords(c: OneClass, reason: string, tz: string, now: Date, t?: Words, children?: Children): string {
  return changeNotice({ ...c.session, status: 'scheduled' }, withStatus(c.session, 'cancelled', tz), c.toFamilies, c.session.starts_at, tz, now, reason.trim() ? cancelNote(reason, t) : '', t, children)?.message ?? '';
}
export function moveWords(c: OneClass, startsAt: string, tz: string, now: Date, t?: Words, children?: Children): string {
  return changeNotice(c.session, withStatus(c.session, 'scheduled', tz), c.toFamilies, startsAt, tz, now, '', t, children)?.message ?? '';
}
export function restoreWords(c: OneClass, tz: string, now: Date, t?: Words, children?: Children): string {
  return changeNotice({ ...c.session, status: 'cancelled' }, withStatus(c.session, 'scheduled', tz), c.toFamilies, c.session.starts_at, tz, now, '', t, children)?.message ?? '';
}
/** The words the server asks about, for a coach who does not see every child. */
export const askedByServer = (batchId: string, message: string) => (supabase ? wordsToAsk(supabase, { batch: batchId, student: null }, message) : Promise.resolve([]));
/** What became of a message. `recipients`: how many children of the class have a parent in the app who has it; left out or null where nobody can say. */
export type Sent = { duplicate?: boolean; recipients?: number | null; /** The class is marked as told, in the same step. false: nobody has the message, or the class has changed since. Left out: this database does it in two steps. */ told?: boolean };
/** One message under one key, which never reaches families twice. `ordinary`: its words the coach said are no names; said to the database just before it. */
async function deliver(batchId: string, message: string, key: string, academy: string, ordinary: string[], send: () => Promise<unknown>, /** Is the sheet still open? */ still = always): Promise<Sent> {
  if (supabase && academy) await sayOrdinary(supabase, academy, message, ordinary); if (!still()) throw new Left(); let data: unknown;
  // No answer is no "no": the same message is sent once more under its key. It may have been there already; then only the notice to the phones is still missing.
  try { data = await send(); } catch (e) { if (refusalOf(e)) { unheard.delete(key); throw e; } unheard.add(key); await new Promise(done => setTimeout(done, AGAIN_MS)); if (!still()) throw e; data = await send(); }
  const row = ((Array.isArray(data) ? data[0] : null) ?? {}) as Sent; if ((row.duplicate !== true || unheard.has(key)) && row.recipients !== 0) void notifyFamilies(batchId);
  unheard.delete(key); return row;
}
const AGAIN_MS = 700;
/** Keys of messages that got no answer. */
const unheard = new Set<string>();
/** Sends one approved text to the families of a class, in the app only. No answer at all: nobody can say whether families have it, so the text is kept with its key and the same text, also from a later sheet, never reaches them twice (QA-DEF-14601). */
export async function sendToFamilies(batchId: string, message: string, fresh: string, academy = '', ordinary: string[] = [], still = always): Promise<Sent> {
  const id = `${batchId}|${message}`, key = posts.get(id)?.key ?? fresh, mine = era;
  try { const row = await deliver(batchId, message, key, academy, ordinary, () => rpc('send_batch_announcement', { target_batch: batchId, message, key_in: key }), still); posts.delete(id); return row; }
  catch (e) { if (e instanceof Left) throw e; if (refusalOf(e)) { posts.delete(id); throw e; } if (mine === era) { posts.delete(id); posts.set(id, { batchId, message, key }); } throw new NotKnown(); }
}
/** One message under the key it is given, and no other: for a change made just now, where an older message with the same words says nothing. */
export const sendUnderKey = (batchId: string, message: string, key: string): Promise<Sent> => deliver(batchId, message, key, '', [], () => rpc('send_batch_announcement', { target_batch: batchId, message, key_in: key }));
/** Messages to a class that got no answer, the last one last. The next sheet for that class starts with it. */
const posts = new Map<string, { batchId: string; message: string; key: string }>();
export const openPost = (batchId: string): string => [...posts.values()].reverse().find(p => p.batchId === batchId)?.message ?? '';
/** `opened`: when the sheet was opened. A retry in one sheet never sends twice; the same words from a later sheet (cancelled, back on, cancelled again) are a new message.
 *  The message and the mark on the class are one step (supabase/candidates/202612251800_v6_tell_class_families.sql), so the class always knows what families have read (QA-DEF-13751). */
export async function tellFamilies(c: Pick<OneClass, 'id' | 'batchId'> & { session: Pick<OneClass['session'], 'status' | 'starts_at'> }, message: string, opened: number, became: Partial<State> = {}, academy = '', ordinary: string[] = [], /** One message for several classes of a batch: its key. */ shared?: string, still = always): Promise<Sent> {
  const now = { status: became.status ?? c.session.status, starts_at: became.starts_at ?? c.session.starts_at }, state = stateOf(now), before = open.get(c.id), key = before?.state === state && before.message === message ? before.key : shared ?? noticeKey(c.batchId, `${c.id}|${opened}`, message), mine = era;
  const once = () => rpc('tell_class_families', { target_session: c.id, became: now.status, begins: now.starts_at, message, key_in: key }), send = () => once().catch(e => { if (!['PGRST202', '42883'].includes(refusalOf(e) ?? '')) throw e; return rpc('send_batch_announcement', { target_batch: c.batchId, message, key_in: key }); });
  let row: Sent; try { row = await deliver(c.batchId, message, key, academy, ordinary, send, still); } catch (e) {
    if (e instanceof Left) throw e;
    // Still no answer: the class itself says whether families have it.
    if (!refusalOf(e)) { const there = await look(c.id).catch(() => null); if (there?.notice_state === 'sent' && stateOf(there) === state) { unheard.delete(key); open.delete(c.id); void notifyFamilies(c.batchId); const again = await once().catch(() => null); return { ...((Array.isArray(again) ? again[0] : null) ?? {}), told: true } as Sent; } } // only asks how many have it: with 202612252200 that function sends nothing for a class that is marked as told, also when another phone told them (review P267)
    if (refusalOf(e)) open.delete(c.id); else if (mine === era) open.set(c.id, { state, message, key }); throw refusalOf(e) ? e : new NotKnown(); }
  open.delete(c.id); if (row.told === undefined && row.recipients !== 0) { told.set(c.id, state); await settle(c.id); }
  return row;
}
/** By class: the approved message about what it has become that got no answer. Families may have it, so "Tell parents" offers these very words, under the same key: they never have it twice. */
const open = new Map<string, { state: string; message: string; key: string }>(); let era = 0;
seen.onForget(() => { era++; open.clear(); posts.clear(); unheard.clear(); told.clear(); }); // signed out: also what is still on its way is not kept
export const openMessage = (c: OneClass): string | null => { const m = open.get(c.id); return m?.state === stateOf(c.session) ? m.message : null; };
/** Classes whose message has gone out but whose "told" mark is not saved yet: never offered again, and marked as soon as the database can be reached. */
type State = { status: string; starts_at: string };
const stateOf = (s: State) => `${s.status}|${Date.parse(s.starts_at)}`;
/** By class: what it had become when families were told. Changed since, perhaps on another phone, is a new thing to tell. */
const told = new Map<string, string>();
const settle = (id: string) => rpc('mark_class_notice_sent', { target_session: id }).then(() => { told.delete(id); }, () => undefined);
export function withTold<S extends State & { id: string; notice_state?: string }>(sessions: S[]): S[] {
  return sessions.map(s => { if (s.notice_state !== 'not_sent' || told.get(s.id) !== stateOf(s)) return s; void settle(s.id); return { ...s, notice_state: 'sent' }; });
}
type Row = State & { ends_at: string; notice_state?: string | null; cancel_reason?: string | null };
/** The class as it stands now. A short wait only, a second try included: the coach stands before the sheet, and pressing again looks again. */
const LOOK_MS = 3500;
async function look(id: string): Promise<Row> {
  if (!supabase) throw new Error('Client unavailable'); let timer: ReturnType<typeof setTimeout> | undefined; const late = new Promise<never>((_, no) => { timer = setTimeout(() => no(new NotKnown()), LOOK_MS); });
  try { const r = await Promise.race([supabase.from('class_sessions').select('status,starts_at,ends_at,notice_state,cancel_reason').eq('id', id).single(), late]); if (r.error) throw r.error; return r.data as Row; } finally { clearTimeout(timer); }
}
/** One sheet's try at a change. `unsure`: an earlier press got no answer, so the change may be there already. */
export type Attempt = { unsure: boolean };
/** A new change to the class is a new thing to tell. Where the answer gets lost the class itself is read: what it became counts, not what was heard (QA-DEF-13741). Answers whether families still have to be told.
 *  A plain "no" of the database stays a no, unless an earlier press of the same sheet got no answer: then it may have been that press. */
async function changing(id: string, attempt: Attempt, there: (now: Row) => boolean, work: () => Promise<unknown>, still = always): Promise<boolean> {
  const read = async () => { let now: Row; try { now = await look(id); } catch { attempt.unsure = true; throw new NotKnown(); } if (!there(now)) return null; told.delete(id); open.delete(id); attempt.unsure = false; return now; };
  if (attempt.unsure) { const now = await read(); if (now) return now.notice_state !== 'sent'; if (!still()) throw new Left(); }
  try { await work(); } catch (e) { if (refusalOf(e) && !attempt.unsure) throw e; attempt.unsure = true; const now = await read(); if (now) return now.notice_state !== 'sent'; throw e; }
  told.delete(id); open.delete(id); attempt.unsure = false; return true;
}
export const cancelOne = (c: OneClass, reason: string, attempt: Attempt, still = always) => changing(c.id, attempt, now => now.status === 'cancelled' && (now.cancel_reason ?? '').trim() === reason.trim() /* another reason: another phone */, () => cancelClass(c.id, reason), still);
export const moveOne = (c: OneClass, startsAt: string, endsAt: string, attempt: Attempt, still = always) => changing(c.id, attempt, now => now.status === 'scheduled' && Date.parse(now.starts_at) === Date.parse(startsAt) && Date.parse(now.ends_at) === Date.parse(endsAt), () => rpc('move_class', { target_session: c.id, begins_at: startsAt, finishes_at: endsAt }), still);
export const restoreOne = (academy: string, c: OneClass, tz: string, attempt: Attempt, still = always) => changing(c.id, attempt, now => now.status === 'scheduled', () => saveClass(academy, withStatus(c.session, 'scheduled', tz), tz), still);
export const startOne = (c: OneClass) => rpc('start_class', { target_session: c.id });
export const saveStyle = (style: string) => rpc('save_course_style', { style });
/** What somebody said about a class (supabase/candidates/202612251100_v6_class_kit_checked.sql). `seen`: the answer the coach was looking at, null for none: over another one it is refused (QA-DEF-13563). */
const answer = (batch: string, name: string, args: Record<string, unknown>) => rpc(name, { target_batch: batch, ...args }).then(done => { answered(batch); return done; }, e => { const no = refusalOf(e); if (!no || staleCode(no)) answered(batch); throw e; });
/** How old its children are. */
export const saveAges = (batch: string, band: AgeBand, seen: AgeBand | null) => answer(batch, 'save_class_ages_checked', { new_band: band, seen_band: seen });
/** What kit it has. Only the course's own names are sent, never typed words. */
export const saveKit = (batch: string, items: string[], have: boolean, seen: boolean | null) => answer(batch, 'save_class_kit_checked', { items, have_in: have, seen_in: seen });
