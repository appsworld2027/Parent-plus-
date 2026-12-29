// What will be taught: the plan of one class, the idea of the day and the four weeks, from the course packs and the coach's own saved plan.
// The same choices as Today (src/v6/today/teach.ts), so the band, the plan and the idea never disagree. Physical subjects keep the safety gate.
import { forgetTeachFacts, knownFor, loadTeachFacts, type Origin } from './teachFacts';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../auth/client';
import { loadPackResult, planFits, type Activity, type AgeBand, type ExpertisePack } from '../../curriculum/lessons';
import type { Library } from '../../library';
import { addActivityToPlan, loadIdeaHistory, loadSessionPlan, planHasIdea, savePlanOver, saveIdeaState, type IdeaHistory, type MonthRoadmap, type SessionPlan } from '../../teaching';
import { approveRoadmapPath, shareRoadmapPath } from '../../teachingpath/bridge';
import { emptyPath } from '../../teachingpath/path';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { useLook, type LookCoach } from '../../ui/v6/look';
import type { ClassSession } from '../../classes/model';
import { holdPlan, keepPlan, queuedPlan, replacePlan, useKept } from '../outbox';
import { seen, useReturned } from '../shell/seen';
import type { OneClass } from './model';
import type { Month } from './month';
import { about, batchFacts, classFacts, ideaOf, moreIdeas, noClass, offeredTo, planOf, type ClassFacts, type FactRows } from './picked';

/** The coach's own words live beside the suggested plan (V6-SCR-17). */
export type OwnPlan = SessionPlan & { own?: string };
export const OWN_MAX = 2000;

/** What is needed to know of a class to say its lesson. */
export type Lessoned = Pick<OneClass, 'id' | 'batchId'> & { session: { id: string; batch_id: string; starts_at: string; ends_at: string } };
export type Course = { /** null while it is on its way or could not be fetched. */ pack: ExpertisePack | null; failed: boolean; retry: () => void };
export const subjectsOf = (coach: LookCoach): readonly string[] => coach.subjects ?? [coach.subject];
/** What the teaching of one class is chosen from; without a class, the coach's main subject for the youngest it serves. */
export function useClassFacts(teach: FactRows | null | undefined, session: { id: string; batch_id: string; starts_at: string } | null | undefined): ClassFacts {
  const { coach } = useLook(); return useMemo(() => (teach && session ? classFacts(teach, subjectsOf(coach), session) : noClass(subjectsOf(coach))), [teach, session?.id, session?.batch_id, session?.starts_at, coach]); // eslint-disable-line react-hooks/exhaustive-deps -- a class is told by its id, group and hour
}
/** The same for a class that may have no date yet. */
export function useGroupFacts(teach: FactRows | null | undefined, batch: string, session?: { id: string; batch_id: string; starts_at: string } | null): ClassFacts {
  const { coach } = useLook(), dated = useClassFacts(teach, session); return useMemo(() => (session || !teach || !batch ? dated : batchFacts(teach, subjectsOf(coach), batch, new Date())), [dated, teach, batch, !session, coach]); // eslint-disable-line react-hooks/exhaustive-deps -- as above
}
/** The course of a class by its code, else the one of the coach's main subject. Some are files of their own, fetched when first needed. One that cannot be fetched is said to have failed: the general course is
 *  never shown in its place (only a subject that has no course of its own uses the general one, src/curriculum/loader.ts). */
export function useCourse(code?: string): Course {
  const { coach } = useLook(), course = code ?? noClass(subjectsOf(coach)).course, all = useCourses([course]); return { pack: all.packs[course] ?? null, failed: all.failed, retry: all.retry };
}
/** `from`: the course each activity and growth idea belongs to. */
export type Offered = ExpertisePack & { from: Record<string, ExpertisePack> };
/** What any of the coach's classes may be shown, for a screen about none of them: the course of the next class with the activities of all. */
export function useOffered(data: { teach: FactRows | null | undefined; batches: readonly { id: string; archived_at?: string | null }[] }, main: ExpertisePack | null, facts: ClassFacts): Offered | null {
  const { coach } = useLook(), { teach } = data, each = useMemo(() => (teach ? data.batches.filter(b => !b.archived_at).map(b => batchFacts(teach, subjectsOf(coach), b.id, new Date())) : []), [teach, data.batches, coach]), own = noClass(subjectsOf(coach)).course, { packs } = useCourses([own, ...each.map(f => f.course)]);
  return useMemo(() => { if (!main) return null; const all = [offeredTo(main, facts), ...each.filter(f => packs[f.course]).map(f => offeredTo(packs[f.course], f))], courses = [main, ...Object.values(packs)]; return { ...all[0], activities: [...new Map(all.flatMap(p => p.activities).map(a => [a.id, a])).values()], growthIdeas: [...new Map(courses.flatMap(p => p.growthIdeas ?? []).map(g => [g.id, g])).values()], from: Object.fromEntries([...courses.flatMap(p => (p.growthIdeas ?? []).map(g => [g.id, p])), ...all.flatMap(p => p.activities.map(a => [a.id, p]))]) }; }, [main, facts, each, packs]);
}
/** Several at once, for the classes of a coach who teaches more than one subject. `packs` holds the ones that arrived. */
export function useCourses(codes: readonly string[]): { packs: Record<string, ExpertisePack>; ready: boolean; failed: boolean; retry: () => void } {
  const key = [...new Set(codes)].sort().join(' '), [read, setRead] = useState<{ key: string; packs: Record<string, ExpertisePack>; failed: boolean } | null>(null), [again, setAgain] = useState(0), returned = useReturned();
  useEffect(() => {
    let live = true; const asked = key.split(' ').filter(Boolean); setRead(now => (now?.failed ? null : now));
    void Promise.all(asked.map(async code => [code, await loadPackResult(code)] as const)).then(all => {
      const good = all.filter(([, r]) => r.fellBack !== 'load-failed' && r.fellBack !== 'code-mismatch'); if (live) setRead({ key, packs: Object.fromEntries(good.map(([code, r]) => [code, r.pack])), failed: good.length < all.length });
    });
    return () => { live = false; };
  }, [key, again, returned]);
  const mine = read?.key === key ? read : null;
  return { packs: mine?.packs ?? NO_PACKS, ready: !!mine && !mine.failed, failed: !!mine?.failed, retry: useCallback(() => setAgain(n => n + 1), []) };
}
const NO_PACKS: Record<string, ExpertisePack> = {};
/** What the coach saved and put aside (V6-R-38), read once and again after a save. It only ranks ideas, so a failed read ranks nothing. */
const histories = new Map<string, Promise<IdeaHistory>>(), readers = new Set<() => void>();
seen.onForget(() => histories.clear());
export function useIdeaHistory(userId: string): IdeaHistory | null {
  const [read, setRead] = useState<{ userId: string; history: IdeaHistory } | null>(null), [again, setAgain] = useState(0);
  useEffect(() => { const more = () => setAgain(n => n + 1); readers.add(more); return () => { readers.delete(more); }; }, []);
  useEffect(() => {
    if (!userId) return; let live = true;
    const known = histories.get(userId) ?? loadIdeaHistory(supabase as never, userId).then(r => { if (!r.ok) histories.delete(userId); return r.history; }); histories.set(userId, known);
    void known.then(history => { if (live) setRead({ userId, history }); });
    return () => { live = false; };
  }, [userId, again]);
  return read?.userId === userId ? read.history : null;
}
/** The same, read once more where a save has just cleared it. */
export const historyNow = (userId: string): Promise<IdeaHistory | null> => (histories.get(userId) ?? loadIdeaHistory(supabase as never, userId).then(r => (r.ok ? r.history : null))).catch(() => null);
/** The idea of the day for one class (the next one, where a screen is about none): the same on every screen that shows it. */
export function useIdea(userId: string, teach: FactRows | null | undefined, session: ClassSession | null | undefined): Course & { idea: Activity | null; /** For Ideas, under the idea of the day. */ more: Activity[]; ready: boolean } {
  const facts = useClassFacts(teach, session), course = useCourse(facts.course), history = useIdeaHistory(userId), ready = !!teach && !!course.pack && !!history;
  const date = new Date().toISOString().slice(0, 10), idea = ready ? ideaOf(course.pack!, facts, userId, date, history!) : null;
  return { ...course, ready, idea, more: ready ? moreIdeas(course.pack!, facts, userId, date, history!, idea) : [] };
}
type SavedPlan = { plan: OwnPlan | null; version: number };
/** The last read plan of each class, in memory and for one coach: a plan screen opens without a connection once its class was seen. */
let known: { owner: string; plans: Map<string, SavedPlan> } = { owner: '', plans: new Map() };
seen.onForget(() => { known = { owner: '', plans: new Map() }; });
/** The lesson of one class, for every screen that names it: the one the coach saved while it still fits the class, else the one chosen now. */
export function useLesson(c: Lessoned | null | undefined, teach: (FactRows & Origin) | null | undefined) {
  const auth = useAuth(), owner = auth.session?.user.id ?? '', academy = auth.academy?.id ?? '', role = appRole(auth.academy), facts = useClassFacts(teach, c?.session), { pack, failed, retry } = useCourse(facts.course), id = c?.id ?? '', onPhone = useKept('plan', id), returned = useReturned();
  const [read, setRead] = useState<(SavedPlan & { id: string; refused: string | null; failed: boolean; waits: boolean }) | null>(null), [again, setAgain] = useState(0);
  if (known.owner !== owner) known = { owner, plans: new Map() };
  useEffect(() => {
    if (!id || !supabase) return; let live = true; const { plans } = known;
    void (async () => {
      const kept = await queuedPlan(owner, academy, id), waits = kept?.state === 'waiting' ? kept : null;
      const tell = () => { const got = plans.get(id); if (live) setRead({ id, plan: waits?.plan ?? got?.plan ?? null, version: got?.version ?? waits?.base ?? 0, refused: kept && !waits ? kept.plan.own ?? '' : null, failed: !got && !waits, waits: !!waits }); };
      if (waits || plans.has(id)) tell(); // at once: without a connection the read below takes seconds to give up
      const r = await loadSessionPlan(supabase as never, id); if (r.ok) plans.set(id, { plan: (r.saved?.plan as OwnPlan | undefined) ?? null, version: r.saved?.version ?? 0 }); if (live) { if (r.ok) seen.got('plan'); else if (plans.has(id)) seen.missed('plan'); } tell();
    })();
    return () => { live = false; };
  }, [id, again, owner, academy, onPhone, returned]);
  const mine = read?.id === id ? read : null, saved = mine?.plan ?? null;
  // What was taught stays what was taught. Until the class is over a lesson that is no longer safe is not shown.
  const over = !!c && Date.parse(c.session.ends_at) <= Date.now(), begun = !!c && Date.parse(c.session.starts_at) <= Date.now() && (c.session as { status?: string }).status !== 'cancelled', unread = !!teach?.unread, /** Shown, never saved from: another phone may have changed what the lesson is chosen from. */ sure = !!teach && !unread && !(knownFor(teach, c?.session.starts_at) as Origin).remembered, /** No lesson is saved: nothing at all, or the coach's words alone. */ open = !saved?.stages?.length && !mine?.waits, fits = !!saved?.stages?.length && !!pack && ((over && saved.pack === pack.code) || planFits(pack, saved, about(pack, facts))), plan: OwnPlan | null = pack && c && !unread ? (saved?.stages?.length && isOld(facts) ? renewed(pack, facts, c.session, saved) : fits ? saved : planOf(pack, facts, c.session)) : null;
  if (plan && plan !== saved && !sure) guessed.add(plan);
  // A class that has begun keeps its lesson, also where nobody tapped Start; once the answer of now is here.
  const keep = begun && !!mine && !mine.failed && !failed && open && !!plan && sure && role !== 'Admin' && !pinned.has(id);
  // `plan`: the course is there. A course that is a file of its own can come after everything else (QA-DEF-13736).
  const settle = begun && !!plan && !!mine && !mine.failed && !failed && !!saved?.stages?.length && isOld(facts) && sure && role !== 'Admin' && !pinned.has(id);
  useEffect(() => { if (!settle || pinned.has(id)) return; pinned.add(id); void settleOld({ owner, academy }, pack!, facts, c!, saved!.templateId).then(end => { if (end === 'failed') pinned.delete(id); if (end === 'kept') setAgain(n => n + 1); }); }, [settle, id, returned]); // eslint-disable-line react-hooks/exhaustive-deps -- as below
  useEffect(() => { if (!keep || pinned.has(id)) return; pinned.add(id); void pinLesson({ owner, academy }, c!, plan!).then(end => { if (end === 'failed') pinned.delete(id); if (end === 'kept') setAgain(n => n + 1); }); }, [keep, id, returned]); // eslint-disable-line react-hooks/exhaustive-deps -- once for a class, with the lesson shown when it is known to have begun
  return { pack, facts, plan, /** The coach saved a lesson that no longer fits the ages, kit or subject of the class. */ stale: !unread && !!pack && !!saved?.stages?.length && !fits && !isOld(facts), own: saved?.own ?? '', /** What the coach saved, as it was saved. */ saved, /** No lesson is saved yet. */ open, /** The saved version these words stand on. */ version: mine?.version ?? 0, /** Words the server refused later: shown again for the coach to save. */ refused: mine?.refused ?? null, ready: !!pack && !!mine, failed: failed || (unread && !teach?.waits) || !!mine?.failed, retry: () => { setAgain(n => n + 1); if (failed) retry(); } };
}
/** What a class is taught from at this moment, for whoever saves its lesson: another phone may have corrected its ages, kit or subject since the screen was opened (QA-DEF-15088).
 *  null: it could not be read, or not in time. Then no lesson is chosen; nobody waits longer than this. */
const FACTS_MS = 6000;
async function nowFor(academy: string, shown: FactRows & Origin, subjects: readonly string[], session: Lessoned['session']): Promise<{ pack: ExpertisePack; facts: ClassFacts } | null> {
  let late: ReturnType<typeof setTimeout> | undefined;
  const read = async () => { const now = await loadTeachFacts(academy); if (now.remembered || now.unread) return null; const facts = classFacts(asRead(shown, now), subjects, session), { pack, fellBack } = await loadPackResult(facts.course); return fellBack === 'load-failed' || fellBack === 'code-mismatch' ? null : { pack, facts }; };
  try { return await Promise.race([read().catch(() => null), new Promise<null>(done => { late = setTimeout(() => done(null), FACTS_MS); })]); } finally { clearTimeout(late); }
}
/** The dates and children of the screen with the answers of now; nothing of an older answer stays. */
const asRead = (shown: FactRows & Origin, now: FactsRead): FactRows & Origin => ({ ...shown, ages: undefined, subjects: undefined, first: undefined, from: undefined, ...now, remembered: undefined, unread: undefined, waits: undefined });
type FactsRead = Awaited<ReturnType<typeof loadTeachFacts>>;
/** The lesson of a class by these facts: the saved one while it fits, and always once the class is over, else the one chosen now with the coach's words beside it. */
function lessonBy(pack: ExpertisePack, facts: ClassFacts, session: Lessoned['session'], saved: OwnPlan | null | undefined): OwnPlan | null {
  if (saved?.stages?.length) { if (isOld(facts)) return renewed(pack, facts, session, saved); if ((Date.parse(session.ends_at) <= Date.now() && saved.pack === pack.code) || planFits(pack, saved, about(pack, facts))) return saved; }
  const suggested = planOf(pack, facts, session); return suggested && saved?.own ? { ...suggested, own: saved.own } : suggested;
}
/** Keeps the coach's own words for this class, with its lesson beside them. The words are on the phone before anything is waited for, so a page that ends loses none (review of #974): beside the lesson that is saved already, or alone. Then the
 *  facts of now are read and the lesson takes its place beside them; where they cannot be read, the words go as they are and the class gets its lesson when it begins.
 *  'kept': no connection, it goes by itself later. 'gone': meanwhile they were sent or replaced, or the coach signed out. Throws a refusal. */
export async function saveOwn(who: { owner: string; academy: string }, shown: FactRows & Origin, subjects: readonly string[], pack: ExpertisePack, c: OneClass, saved: OwnPlan | null, own: string, version: number): Promise<'saved' | 'kept' | 'gone'> {
  const none: OwnPlan = { pack: pack.code, curriculumVersion: pack.version, templateId: '', title: '', objective: '', minutes: 0, stages: [], materials: [], observe: [] }, there = saved?.stages?.length ? saved : none;
  const words = (plan: OwnPlan) => ({ ...who, session: c.id, batch: c.batchId, plan: { ...plan, batchId: c.batchId, sessionId: c.id, own: own.trim() } as OwnPlan, base: version });
  const held = await holdPlan(words(there)); if (!held) return keepPlan(words(there)); // no room on the phone: straight to the server, or said so
  const now = await nowFor(who.academy, shown, subjects, c.session); return replacePlan(held, words((now && lessonBy(now.pack, now.facts, c.session, saved)) ?? there));
}
/** A class that starts keeps the lesson it starts with, whatever is answered about ages or kit later. It is only ever added: the database takes one plan per class, so an insert is refused where the coach has
 *  one, also one this phone has not read; only where that one is the coach's words alone, the lesson goes beside them. Words still waiting on this phone go first. Not saved is no reason to stop the start: the lesson is then chosen again. */
export async function pinLesson(who: { owner: string; academy: string }, c: Lessoned, plan: OwnPlan): Promise<'kept' | 'there' | 'failed'> {
  try { if (!supabase || guessed.has(plan)) return 'failed'; if (await queuedPlan(who.owner, who.academy, c.id)) return 'there'; const { error } = await supabase.from('session_plans').insert({ batch_id: c.batchId, session_id: c.id, pack: plan.pack, status: 'approved', plan }); return !error ? 'kept' : error.code === '23505' ? await besideWords(c, plan) : 'failed'; } catch { return 'failed'; /* as above */ }
}
/** A class that starts by the coach's hand, maybe before its hour: its lesson is chosen from the facts of now. Where they cannot be read nothing is kept, and it is chosen again once the class has begun. */
export async function pinStart(who: { owner: string; academy: string }, shown: FactRows & Origin, subjects: readonly string[], c: Lessoned): Promise<'kept' | 'there' | 'failed'> {
  const now = await nowFor(who.academy, shown, subjects, c.session), plan = now && planOf(now.pack, now.facts, c.session); return plan ? pinLesson(who, c, plan) : 'failed';
}
/** Over the very version that was read and as the same version, as settleOld does it: the coach may be typing more words. */
async function besideWords(c: Lessoned, plan: OwnPlan): Promise<'kept' | 'there' | 'failed'> {
  const read = await loadSessionPlan(supabase as never, c.id); if (!read.ok) return 'failed'; const words = read.saved?.plan as OwnPlan | undefined; if (!read.saved || !words || words.stages?.length) return 'there';
  const { data, error } = await supabase!.from('session_plans').update({ pack: plan.pack, status: 'approved', plan: { ...plan, batchId: c.batchId, sessionId: c.id, ...(words.own ? { own: words.own } : {}) } }).eq('id', read.saved.id).eq('version', read.saved.version).select('id'); return error ? 'failed' : data?.length ? 'kept' : 'there';
}
/** A plan saved before the course was approved gives way to the lesson the coach has seen since. Once the class begins that one is saved in its place, so no later answer changes what was taught (13616). `was`: the lesson of the plan that gives way; anything newer stays. */
export async function settleOld(who: { owner: string; academy: string }, pack: ExpertisePack, facts: ClassFacts, c: Lessoned, was: string): Promise<'kept' | 'there' | 'failed'> {
  try {
    if (!supabase) return 'failed'; if (await queuedPlan(who.owner, who.academy, c.id)) return 'there';
    const read = await loadSessionPlan(supabase as never, c.id); if (!read.ok) return 'failed'; const saved = read.saved?.plan as OwnPlan | undefined; if (!read.saved || !saved?.stages?.length || saved.templateId !== was) return 'there';
    const lesson = renewed(pack, facts, c.session, saved); if (!lesson) return 'there'; // the course has none for this class as it stands: nothing was shown, and the answer must stay correctable
    // Only over the very version that was read, so words or an idea saved meanwhile stay; and as the same version, because the app's own step is no change of the coach's: words they are typing are not refused.
    const plan: OwnPlan = { ...lesson, batchId: c.batchId, sessionId: c.id }, { data, error } = await supabase.from('session_plans').update({ pack: plan.pack, status: 'approved', plan }).eq('id', read.saved.id).eq('version', read.saved.version).select('id');
    return error ? 'failed' : data?.length ? 'kept' : 'there';
  } catch { return 'failed'; }
}
/** The same for the old plans of others: where the owner answers, that of the invited coach. The database gives only the lesson and the ideas that were added, never that coach's own words or titles, and keeps the words itself (supabase/candidates/202612251300_v6_settle_class_plan.sql). */
async function settleOthers(pack: ExpertisePack, batch: string, held: readonly { facts: ClassFacts; session: Lessoned['session'] }[]): Promise<void> {
  if (!held.length || !supabase) return; const read = await supabase.rpc('v6_old_class_plans', { target_batch: batch });
  if (read.error) { if (['PGRST202', '42883'].includes(read.error.code)) return; throw read.error; } // not in this database yet: as before
  await Promise.all(((read.data ?? []) as { id: string; session_id: string; version: number; plan: OwnPlan }[]).map(async old => {
    const c = held.find(h => h.session.id === old.session_id), lesson = c && old.plan?.templateId ? renewed(pack, c.facts, c.session, old.plan) : null; if (!lesson) return;
    const { error } = await supabase!.rpc('v6_settle_class_plan', { target_plan: old.id, read_version: old.version, lesson }); if (error) throw error;
  }));
}
/** Before an answer about ages or kit changes what a class is offered: the lessons of its classes that have begun are saved as they were. Throws where one could not be saved: then the answer is not saved either, and a taught lesson stays (review P297). */
export async function freezeTaught(who: { owner: string; academy: string }, shown: FactRows & Origin, batch: string, pack: ExpertisePack, subjects: readonly string[], now = Date.now()): Promise<void> {
  let teach: FactRows & Origin = shown; // what is only remembered is read first
  if (teach.remembered && !teach.unread) { const now = await loadTeachFacts(who.academy); if (now.remembered || now.unread) throw new Error('Taught lessons not saved'); teach = asRead(teach, now); }
  if (teach.unread) return; const begun = teach.sessions.filter(s => s.batch_id === batch && s.status !== 'cancelled' && (!teach.taught?.[s.id]?.lesson /* none, or the coach's words alone */ || isOld(classFacts(teach, subjects, s))) && Date.parse(s.starts_at) <= now && Date.parse(s.starts_at) > now - 15 * 86_400_000);
  const all = await Promise.all(begun.map(async s => { const session = { ...s, ends_at: s.ends_at ?? s.starts_at }, f = classFacts(teach, subjects, s); if (isOld(f)) return f.course === pack.code ? settleOld(who, pack, f, { id: s.id, batchId: batch, session }, teach.taught![s.id].lesson) : 'there' as const; const plan = f.course === pack.code ? planOf(pack, f, session) : null; return plan ? pinLesson(who, { id: s.id, batchId: batch, session }, plan) : 'there' as const; }));
  const held = begun.map(s => ({ facts: classFacts(teach, subjects, s), session: { ...s, ends_at: s.ends_at ?? s.starts_at } })).filter(h => isOld(h.facts) && h.facts.course === pack.code);
  if (all.includes('failed') || !(await settleOthers(pack, batch, held).then(() => true, () => false))) throw new Error('Taught lessons not saved');
}
/** A plan saved before the course was approved gets the lesson of the course; the coach's own words and the ideas they added stay. */
function renewed(pack: ExpertisePack, facts: ClassFacts, session: Lessoned['session'], saved: OwnPlan): OwnPlan | null {
  const now = planOf(pack, facts, session), may = new Set(offeredTo(pack, facts).activities.map(a => a.id)); if (!now) return null;
  return pack.activities.filter(a => may.has(a.id) && planHasIdea(saved, a)).reduce<OwnPlan>((plan, a) => withIdea(plan, a, pack), saved.own ? { ...now, own: saved.own } : now);
}
const isOld = (facts: ClassFacts) => !!facts.way?.[facts.at ?? -1]?.old;
/** Classes whose lesson was saved from this phone because they had begun. One that could not be saved is tried again when a screen next shows it. */
const pinned = new Set<string>();
/** Lessons chosen from facts that are only remembered. */
const guessed = new WeakSet<object>();
export function withIdea(plan: OwnPlan, idea: Activity, pack: ExpertisePack): OwnPlan {
  return planHasIdea(plan, idea) ? plan : { ...addActivityToPlan(plan, idea, pack), ...(plan.own ? { own: plan.own } : {}) };
}
export async function addIdea(who: { academy: string }, shown: FactRows & Origin, subjects: readonly string[], c: OneClass, idea: Activity): Promise<boolean> {
  if (!supabase) return false; const now = await nowFor(who.academy, shown, subjects, c.session); if (!now) return false; // a lesson the coach saved is never replaced because its kit could not be read
  const { pack, facts } = now; if (!offeredTo(pack, facts).activities.some(a => a.id === idea.id)) return false; // chosen for other ages, kit or another subject
  for (let i = 0; i < 3; i++) { // saved elsewhere between the read and the write: the idea goes into what is there now
    const read = await loadSessionPlan(supabase as never, c.id); if (!read.ok) return false; // never save over a plan that could not be read
    const plan = lessonBy(pack, facts, c.session, read.saved?.plan as OwnPlan | undefined);
    if (!plan) return false; if (planHasIdea(plan, idea)) return true;
    try { if (await savePlanOver(supabase, { ...withIdea(plan, idea, pack), batchId: c.batchId, sessionId: c.id }, read.saved?.version ?? 0)) return true; } catch { return false; }
  }
  return false;
}
/** Puts an idea aside: another one takes its place at once, on every open screen. Aside twice, it is not offered again (V6-R-38). */
export const asideIdea = async (id: string, date: string) => { const ok = !!supabase && (await saveIdeaState(supabase as never, id, 'not_relevant', date)).ok; if (ok) { histories.clear(); readers.forEach(read => read()); } return ok; };
export const keepIdea = async (id: string, date: string) => { const ok = !!supabase && (await saveIdeaState(supabase as never, id, 'saved', date)).ok; if (ok) { histories.clear(); readers.forEach(read => read()); } return ok; };

/** "3–12": the ages a plan's lesson was written for. */
export function agesOf(pack: ExpertisePack, plan: SessionPlan): string {
  return agesIn(pack.sessionTemplates.find(t => t.id === plan.templateId)?.ageBands ?? []);
}
export function agesIn(bands: readonly AgeBand[]): string {
  if (!bands.length) return '';
  const all = bands.flatMap(b => b.replace('+', '').split('-').map(Number)), low = Math.min(...all), high = Math.max(...all);
  return bands.includes('13+') ? `${low}+` : `${low}–${high}`;
}

/** Confirms the four weeks for one class; parents of that class then see their names in their app. */
export async function confirmCourse(pack: ExpertisePack, month: Month, batchId: string, now: Date): Promise<boolean> {
  const roadmap: MonthRoadmap = { batchId, pack: pack.code, variantId: month.id, curriculumVersion: pack.version, title: pack.copy.roadmapTitle, weeks: month.weeks.map(w => ({ ...w, sessions: [] })) };
  try { return (await shareRoadmapPath(supabase as never, approveRoadmapPath(emptyPath(batchId), roadmap, pack, now).path)).ok; } finally { forgetTeachFacts(); }
}
