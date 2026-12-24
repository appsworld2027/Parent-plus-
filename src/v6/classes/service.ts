// What a class action writes. Each goes through an existing service or database function and its checks; nothing here reaches a family without the exact text the coach approved (V6-R-24).
import { refusalOf } from '../outbox/outbox';
import { answered } from './teachFacts';
import { staleCode } from '../../auth/requestBudget';
import { asksForAnswer, sayOrdinary, wordsToAsk } from '../../shared/nameAnswers';
import type { AgeBand } from '../../curriculum';
import { supabase } from '../../auth/client';
import { cancelClass, saveClass } from '../../classes/service';
import { cancelNote } from '../../classes/cancel';
import { withStatus } from '../../classes/holiday';
import { localParts } from '../../classes/model';
import { changeNotice } from '../../classes/scheduleNotice';
import { noticeKey } from '../../classes/unwell';
import type { AppTextKey, Words } from '../../library';
import { notifyFamilies } from '../../today/pushNotify';
import { v6Date } from '../../ui/v6/dates';
import type { OneClass } from './model';

async function rpc(name: string, args: Record<string, unknown>) {
  if (!supabase) throw new Error('Client unavailable');
  const r = await supabase.rpc(name, args); if (r.error) throw r.error; return r.data as unknown;
}
/** Why a write was refused, as a line of the library. */
export function problem(e: unknown): AppTextKey {
  const code = String((e as { code?: unknown } | null)?.code ?? '');
  if (asksForAnswer(e)) return 'names.answer-first'; if (/cannot name a child/.test(String((e as { message?: unknown } | null)?.message ?? ''))) return 'classes.names-a-child';
  return code === '42501' ? 'classes.not-allowed' : ['P0409', '40001', '22023'].includes(code) ? 'classes.changed-meanwhile' : code === '23505' ? 'classes.same-time' : 'classes.not-saved';
}
export const when = (iso: string, tz: string) => `${v6Date(iso, { timeZone: tz, year: false })} at ${localParts(iso, tz).time}`;

/** The exact words families get; `t`: the library as this screen shows it. Health details are left out by the shared rule (S-33). */
export function cancelWords(c: OneClass, reason: string, tz: string, now: Date, t?: Words): string {
  return changeNotice({ ...c.session, status: 'scheduled' }, withStatus(c.session, 'cancelled', tz), c.toFamilies, c.session.starts_at, tz, now, reason.trim() ? cancelNote(reason, t) : '', t)?.message ?? '';
}
export function moveWords(c: OneClass, startsAt: string, tz: string, now: Date, t?: Words): string {
  return changeNotice(c.session, withStatus(c.session, 'scheduled', tz), c.toFamilies, startsAt, tz, now, '', t)?.message ?? '';
}
export function restoreWords(c: OneClass, tz: string, now: Date, t?: Words): string {
  return changeNotice({ ...c.session, status: 'cancelled' }, withStatus(c.session, 'scheduled', tz), c.toFamilies, c.session.starts_at, tz, now, '', t)?.message ?? '';
}
/** The words the server asks about, for a coach who does not see every child. */
export const askedByServer = (batchId: string, message: string) => (supabase ? wordsToAsk(supabase, { batch: batchId, student: null }, message) : Promise.resolve([]));
/** Sends one approved text to the families of a class, in the app only. The same key never sends twice. */
/** `ordinary`: the words of the message the coach said are no names; said to the database just before it. */
export async function sendToFamilies(batchId: string, message: string, key: string, academy = '', ordinary: string[] = []) {
  if (supabase && academy) await sayOrdinary(supabase, academy, message, ordinary);
  const data = await rpc('send_batch_announcement', { target_batch: batchId, message, key_in: key });
  if ((Array.isArray(data) ? (data[0] as { duplicate?: boolean } | undefined) : undefined)?.duplicate !== true) void notifyFamilies(batchId);
}
/** `opened`: when the sheet was opened. A retry in one sheet never sends twice; the same words from a later sheet (cancelled, back on, cancelled again) are a new message. */
export async function tellFamilies(c: OneClass, message: string, opened: number, became: Partial<State> = {}, academy = '', ordinary: string[] = []) {
  await sendToFamilies(c.batchId, message, noticeKey(c.batchId, `${c.id}|${opened}`, message), academy, ordinary);
  told.set(c.id, stateOf({ ...c.session, ...became })); await settle(c.id);
}
/** Classes whose message has gone out but whose "told" mark is not saved yet: never offered again, and marked as soon as the database can be reached. */
type State = { status: string; starts_at: string };
const stateOf = (s: State) => `${s.status}|${Date.parse(s.starts_at)}`;
/** By class: what it had become when families were told. Changed since, perhaps on another phone, is a new thing to tell. */
const told = new Map<string, string>();
const settle = (id: string) => rpc('mark_class_notice_sent', { target_session: id }).then(() => { told.delete(id); }, () => undefined);
export function withTold<S extends State & { id: string; notice_state?: string }>(sessions: S[]): S[] {
  return sessions.map(s => { if (s.notice_state !== 'not_sent' || told.get(s.id) !== stateOf(s)) return s; void settle(s.id); return { ...s, notice_state: 'sent' }; });
}
/** A new change to the class is a new thing to tell. */
const changing = <T,>(id: string, work: Promise<T>) => work.then(r => { told.delete(id); return r; });
export const cancelOne = (c: OneClass, reason: string) => changing(c.id, cancelClass(c.id, reason));
export const moveOne = (c: OneClass, startsAt: string, endsAt: string) => changing(c.id, rpc('move_class', { target_session: c.id, begins_at: startsAt, finishes_at: endsAt }));
export const restoreOne = (academy: string, c: OneClass, tz: string) => changing(c.id, saveClass(academy, withStatus(c.session, 'scheduled', tz), tz));
export const startOne = (c: OneClass) => rpc('start_class', { target_session: c.id });
export const saveStyle = (style: string) => rpc('save_course_style', { style });
/** What somebody said about a class (supabase/candidates/202612251100_v6_class_kit_checked.sql). `seen`: the answer the coach was looking at, null for none: over another one it is refused (QA-DEF-13563). */
const answer = (batch: string, name: string, args: Record<string, unknown>) => rpc(name, { target_batch: batch, ...args }).then(done => { answered(batch); return done; }, e => { const no = refusalOf(e); if (!no || staleCode(no)) answered(batch); throw e; });
/** How old its children are. */
export const saveAges = (batch: string, band: AgeBand, seen: AgeBand | null) => answer(batch, 'save_class_ages_checked', { new_band: band, seen_band: seen });
/** What kit it has. Only the course's own names are sent, never typed words. */
export const saveKit = (batch: string, items: string[], have: boolean, seen: boolean | null) => answer(batch, 'save_class_kit_checked', { items, have_in: have, seen_in: seen });
