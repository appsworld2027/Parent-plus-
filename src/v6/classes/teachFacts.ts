// What only the database knows about a class's teaching: the kit the coach named, the months its parents were given, its first date, and the lesson of each date that is saved or was taught.
// Without them the choice is the careful one and the count goes by the dates on the phone.
import { supabase } from '../../auth/client';
import type { AgeBand } from '../../curriculum';
import { seen } from '../shell/seen';
import { lostConnection } from '../shell/seenStore';
import type { Approved } from './course';

type Res = { data: unknown; error: unknown };
type Query = PromiseLike<Res> & { [k in 'select' | 'eq' | 'order' | 'limit']: (...a: unknown[]) => Query };
type Client = { from: (table: string) => unknown; rpc?: (name: string, args: Record<string, unknown>) => PromiseLike<Res> };
/** `remembered`: the last known facts, not the answer of now. They may be shown; a lesson is never saved from them. `waits`: nothing is known (`unread`) only because the answer takes long, so nobody is told that it failed. */
export type Origin = { remembered?: true; waits?: true };
/** What a screen keeps for its next opening: from then on it is remembered, and waits for nothing. */
export const asRemembered = <R extends { teach: object }>(rows: R): R => { const { waits: _, ...teach } = rows.teach as Origin; return { ...rows, teach: { ...teach, remembered: true } }; };
/** Facts read before this class began are only remembered for it: its ages or kit may have been changed on another phone since (QA-DEF-15088). By when they were read, not by the clock of a screen: no screen can be a tick too early. */
export const knownFor = <T extends object>(teach: T, startsAt: string | null | undefined): T => { const read = Date.parse((teach as { now?: string }).now ?? ''); return !startsAt || (teach as Origin).remembered || !(read < Date.parse(startsAt)) ? teach : { ...teach, remembered: true }; };
/** The classes that began after these facts were read: then they are asked for again. */
export const begunSince = (teach: object | null | undefined, clock = Date.now()): string => { const { now = '', sessions = [] } = (teach ?? {}) as { now?: string; sessions?: readonly { id: string; starts_at: string; status?: string }[] }, read = Date.parse(now); return sessions.filter(s => s.status !== 'cancelled' && Date.parse(s.starts_at) > read && Date.parse(s.starts_at) <= clock).map(s => s.id).join(' '); };
export type TeachFacts = Origin & { kit: { batch_id: string; item: string; have: boolean }[]; /** By class. */ started: Record<string, string>; /** By class: week names, as parents read them. */ weeks: Record<string, string[]>; /** By class: the age group somebody said. */ ages?: Record<string, AgeBand>; /** By class: the subjects of the coach who teaches it. */ subjects?: Record<string, string[]>;
  /** The database can keep an answer about kit, so the question may be asked. */ asks?: boolean; /** The answers about kit could not be read: until they are, no class counts as having mats. */ unread?: boolean; /** By class: every approval of a course, oldest first. */ months: Record<string, Approved[]>; /** By class: its very first date, and its first one after the course was approved. */ first?: Record<string, string>; from?: Record<string, string>; /** By class date. */ taught: Record<string, { pack: string; lesson: string; at?: string }> };
/** Every screen reads the classes of the last thirteen weeks and one week more than it shows, so that each works out the same lesson for a date. */
export const LESSONS_BACK = 91 * 86_400_000, WEEK_MARGIN = 7 * 86_400_000;

type Told = { batch_id: string; started_at: string | null; weeks: string[] | null; kit: string[]; no_kit?: string[]; subjects?: string[]; ages?: string | null };
type Known = { batch_id: string; first_class: string | null; course_from?: string | null; months: Approved[]; taught: Record<string, { pack: string; lesson: string; at?: string }> };
type Given = { batch_id: string; created_at: string; version?: number; stages?: { name?: string; acts?: unknown }[] };
type Saved = { session_id: string; pack: string; lesson: string | null; updated_at?: string };
const words = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
async function readFacts(academyId: string, client = supabase as unknown as Client | null): Promise<TeachFacts> {
  // Only "this is not in the database yet" gives an empty answer. Anything else throws: then `loadTeachFacts` keeps what the phone knows, and a "no mats" is never lost to a slow line.
  const read = async <T,>(ask: () => PromiseLike<Res>, missing: readonly string[]): Promise<T[] | null> => { const r = await ask(); if (!r.error) return Array.isArray(r.data) ? r.data as T[] : []; if (missing.includes(String((r.error as { code?: unknown }).code))) return null; throw r.error; };
  const ask = <T,>(name: string) => (client?.rpc ? read<T>(() => client.rpc!(name, { target_academy: academyId }), ['PGRST202', '42883']) : Promise.resolve(null));
  const facts: TeachFacts = { kit: [], started: {}, weeks: {}, months: {}, taught: {} }, newest: Record<string, number> = {};
  // Every coach may ask these two (supabase/candidates/202612231840_v6_class_teaching.sql and 202612250300_v6_class_lessons.sql). Where the database does not have them yet, the tables tell the owner about the
  // courses and each coach about their own plans.
  const [first, second] = await Promise.all([ask<Partial<Told>>('class_teaching'), ask<Partial<Known>>('class_lessons')]);
  const told = (first ?? []).filter((c): c is Told => !!c?.batch_id && Array.isArray(c.kit)), known = second?.filter((c): c is Known => !!c?.batch_id && Array.isArray(c.months)) ?? null;
  for (const c of told) {
    if (c.started_at) { facts.started[c.batch_id] = c.started_at; facts.weeks[c.batch_id] = (c.weeks ?? []).filter(Boolean); }
    for (const [items, have] of [[c.kit, true], [c.no_kit ?? [], false]] as const) facts.kit.push(...items.map(item => ({ batch_id: c.batch_id, item, have })));
  }
  if (known?.length) {
    facts.first = {}; facts.from = {};
    for (const c of known) { if (c.first_class) facts.first[c.batch_id] = c.first_class; if (c.course_from) facts.from[c.batch_id] = c.course_from; if (c.months.length) facts.months[c.batch_id] = c.months.map(m => ({ at: m.at, weeks: (m.weeks ?? []).map(w => ({ name: w.name ?? '', lessons: words(w.lessons) })) })); Object.assign(facts.taught, c.taught ?? {}); }
  }
  if (!told.length || !known?.length) {
    const [paths, plans] = await Promise.all([read<Given>(() => (client!.from('batch_teaching_paths') as Query).select('batch_id,created_at,version,stages').eq('academy_id', academyId).order('created_at'), ['PGRST205', '42P01']),
      // The coach's own saved lessons are a help, never a reason to lose what was said about kit.
      known?.length ? null : read<Saved>(() => (client!.from('session_plans') as Query).select('session_id,pack,lesson:plan->>templateId,updated_at').order('updated_at', { ascending: false }).limit(1000), ['PGRST205', '42P01']).catch(e => { if (lostConnection(e)) throw e; return null; })]);
    for (const p of [...paths ?? []].sort((a, b) => (a.version ?? 0) - (b.version ?? 0))) {
      if (!told.length) {
        if (p.created_at && !(facts.started[p.batch_id] <= p.created_at)) facts.started[p.batch_id] = p.created_at;
        // The newest version counts: that is the one parents see.
        if (p.stages && (p.version ?? 0) > (newest[p.batch_id] ?? -1)) { newest[p.batch_id] = p.version ?? 0; facts.weeks[p.batch_id] = p.stages.map(s => s.name ?? '').filter(Boolean); }
      }
      if (!known?.length && p.created_at) (facts.months[p.batch_id] ??= []).push({ at: p.created_at, weeks: (p.stages ?? []).map(s => ({ name: s.name ?? '', lessons: words(s.acts) })) });
    }
    for (const p of plans ?? []) if (p.session_id && p.pack) facts.taught[p.session_id] ??= { pack: p.pack, lesson: p.lesson ?? '', ...(p.updated_at ? { at: p.updated_at } : {}) };
  }
  // A coach whose database has no class_lessons yet knows the start and the newest weeks only.
  for (const id of Object.keys(facts.started)) facts.months[id] ??= [{ at: facts.started[id], weeks: facts.weeks[id].map(name => ({ name, lessons: [] })) }];
  return told.length ? { ...facts, subjects: Object.fromEntries(told.map(c => [c.batch_id, c.subjects ?? []])), ages: Object.fromEntries(told.filter(c => c.ages).map(c => [c.batch_id, c.ages as AgeBand])), asks: true } : facts;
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
/** The last good answer, for whoever shows something while this one is still asked. */
export const lastTeachFacts = (academyId: string): TeachFacts | undefined => { const known = last.get(academyId)?.facts; return known && { ...known, remembered: true }; };
/** For the screens. No connection at all throws, as every other read does. When only this one question fails, attendance, classes and children stay open: with the last good answer, else with `unread`: then no lesson, month or course is offered, saved or confirmed until it was read. */
export async function loadTeachFacts(academyId: string, client = supabase as unknown as Client | null): Promise<TeachFacts> {
  const mine = turn, ask = ++asks;
  try { const facts = await readFacts(academyId, client); if (mine !== turn) return loadTeachFacts(academyId, client); if (ask > (last.get(academyId)?.ask ?? 0)) last.set(academyId, { facts, ask }); return facts; } // an answer that was overtaken is not remembered
  catch (e) {
    if (lostConnection(e) || (typeof navigator !== 'undefined' && navigator.onLine === false)) throw e;
    const known = mine === turn ? last.get(academyId)?.facts : undefined; if (known) return { ...known, remembered: true };
    // The course's day and weeks may still be readable for the owner; what is not known about kit stays unknown.
    const rest = await readFacts(academyId, client && { from: table => client.from(table) }).catch(again => { if (lostConnection(again)) throw again; return { kit: [], started: {}, weeks: {}, months: {}, taught: {} }; }); return { ...rest, unread: true };
  }
}
