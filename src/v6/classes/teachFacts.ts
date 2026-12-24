// What only the database knows about a class's teaching: the kit the coach named, the day its course began and the weeks its parents were given.
// Without them the choice is the careful one and the count goes by the calendar.
import { supabase } from '../../auth/client';
import type { AgeBand } from '../../curriculum';
import { seen } from '../shell/seen';
import { lostConnection } from '../shell/seenStore';

type Res = { data: unknown; error: unknown };
type Query = PromiseLike<Res> & { [k in 'select' | 'eq' | 'order']: (...a: unknown[]) => Query };
type Client = { from: (table: string) => unknown; rpc?: (name: string, args: Record<string, unknown>) => PromiseLike<Res> };
export type TeachFacts = { kit: { batch_id: string; item: string; have: boolean }[]; /** By class. */ started: Record<string, string>; /** By class: week names, as parents read them. */ weeks: Record<string, string[]>; /** By class: the age group somebody said. */ ages?: Record<string, AgeBand>; /** By class: the subjects of the coach who teaches it. */ subjects?: Record<string, string[]>; /** The database can keep an answer about kit, so the question may be asked. */ asks?: boolean; /** The answers about kit could not be read: until they are, no class counts as having mats. */ unread?: boolean };
/** The classes of a whole week, before and after the ones a screen shows, so a lesson's turn is counted the same everywhere. */
export const WEEK_MARGIN = 7 * 86_400_000;

type Told = { batch_id: string; started_at: string | null; weeks: string[] | null; kit: string[]; no_kit?: string[]; subjects?: string[]; ages?: string | null };
type Given = { batch_id: string; created_at: string; version?: number; stages?: { name?: string }[] };
async function readFacts(academyId: string, client = supabase as unknown as Client | null): Promise<TeachFacts> {
  // Only "this is not in the database yet" gives an empty answer. Anything else throws: then `loadTeachFacts` keeps what the phone knows, and a "no mats" is never lost to a slow line.
  const read = async <T,>(ask: () => PromiseLike<Res>, missing: readonly string[]): Promise<T[]> => { const r = await ask(); if (!r.error) return Array.isArray(r.data) ? r.data as T[] : []; if (missing.includes(String((r.error as { code?: unknown }).code))) return []; throw r.error; };
  const facts: TeachFacts = { kit: [], started: {}, weeks: {} }, newest: Record<string, number> = {};
  // Every coach may ask this (supabase/candidates/202612231840_v6_class_teaching.sql). Where the database does not have it yet, there are no kit answers either and the table tells the owner the rest.
  const told = (client?.rpc ? await read<Partial<Told>>(() => client.rpc!('class_teaching', { target_academy: academyId }), ['PGRST202', '42883']) : []).filter((c): c is Told => !!c?.batch_id && Array.isArray(c.kit));
  for (const c of told) {
    if (c.started_at) { facts.started[c.batch_id] = c.started_at; facts.weeks[c.batch_id] = (c.weeks ?? []).filter(Boolean); }
    for (const [items, have] of [[c.kit, true], [c.no_kit ?? [], false]] as const) facts.kit.push(...items.map(item => ({ batch_id: c.batch_id, item, have })));
  }
  if (told.length) return { ...facts, subjects: Object.fromEntries(told.map(c => [c.batch_id, c.subjects ?? []])), ages: Object.fromEntries(told.filter(c => c.ages).map(c => [c.batch_id, c.ages as AgeBand])), asks: true };
  for (const p of await read<Given>(() => (client!.from('batch_teaching_paths') as Query).select('batch_id,created_at,version,stages').eq('academy_id', academyId).order('created_at'), ['PGRST205', '42P01'])) {
    if (p.created_at && !(facts.started[p.batch_id] <= p.created_at)) facts.started[p.batch_id] = p.created_at;
    // The newest version counts: that is the one parents see.
    if (p.stages && (p.version ?? 0) > (newest[p.batch_id] ?? -1)) { newest[p.batch_id] = p.version ?? 0; facts.weeks[p.batch_id] = p.stages.map(s => s.name ?? '').filter(Boolean); }
  }
  return facts;
}

/** The last good answer per academy, in memory only. An answer about ages or kit saved since then makes it untrue (`forgetTeachFacts`). */
const last = new Map<string, { facts: TeachFacts; ask: number }>(); let turn = 0, asks = 0;
export const forgetTeachFacts = () => { turn++; last.clear(); };
seen.onForget(forgetTeachFacts);
type Taught = { teach: { kit?: TeachFacts['kit']; unread?: boolean } };
const told = new Set<(careful: <R extends Taught>(rows: R) => R) => void>();
/** For a screen's own memory of its last rows: what to do with it when the coach has said something about a class's ages or kit. */
export const onAnswer = (f: (careful: <R extends Taught>(rows: R) => R) => void) => { told.add(f); };
/** The coach said something about this class's ages or kit. Until that was read back, what screens remember is `unread`: no lesson is chosen from an older answer ("no mats", and then the line is lost). Everything else on them stays. */
export function answered(batch: string) {
  forgetTeachFacts(); const careful = <R extends Taught>(rows: R): R => ({ ...rows, teach: { ...rows.teach, kit: (rows.teach.kit ?? []).filter(k => k.batch_id !== batch), unread: true } });
  seen.change<Taught>('today ', careful); told.forEach(f => f(careful));
}
/** For the screens. No connection at all throws, as every other read does. When only this one question fails, attendance, classes and children stay open: with the last good answer, else with `unread`: then no lesson, month or course is offered, saved or confirmed until it was read. */
export async function loadTeachFacts(academyId: string, client = supabase as unknown as Client | null): Promise<TeachFacts> {
  const mine = turn, ask = ++asks;
  try { const facts = await readFacts(academyId, client); if (mine !== turn) return loadTeachFacts(academyId, client); if (ask > (last.get(academyId)?.ask ?? 0)) last.set(academyId, { facts, ask }); return facts; } // an answer that was overtaken is not remembered
  catch (e) {
    if (lostConnection(e) || (typeof navigator !== 'undefined' && navigator.onLine === false)) throw e;
    const known = mine === turn ? last.get(academyId)?.facts : undefined; if (known) return known;
    // The course's day and weeks may still be readable for the owner; what is not known about kit stays unknown.
    const rest = await readFacts(academyId, client && { from: table => client.from(table) }).catch(again => { if (lostConnection(again)) throw again; return { kit: [], started: {}, weeks: {} }; }); return { ...rest, unread: true };
  }
}
