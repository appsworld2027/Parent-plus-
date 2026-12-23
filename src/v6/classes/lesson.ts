// What will be taught: the plan of one class, the idea of the day and the four weeks, from the course packs and the coach's own saved plan.
// The same choices as Today (src/v6/today/teach.ts), so the band, the plan and the idea never disagree. Physical subjects keep the safety gate.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../auth/client';
import { loadPackResult, type Activity, type ExpertisePack } from '../../curriculum';
import { todaySafePack } from '../../experience';
import type { AppTextKey, Library } from '../../library';
import { addActivityToPlan, buildPlan, loadIdeaHistory, loadSessionPlan, pickTryThis, planHasIdea, savePlan, saveIdeaState, type IdeaHistory, type MonthRoadmap, type SessionPlan } from '../../teaching';
import { approveRoadmapPath, shareRoadmapPath } from '../../teachingpath/bridge';
import { emptyPath } from '../../teachingpath/path';
import { drawnSubject, v6Course } from '../../onboarding/v6Subjects';
import { useAuth } from '../../auth/AuthProvider';
import { useLook } from '../../ui/v6/look';
import { keepPlan, queuedPlan, useKept } from '../outbox';
import { seen } from '../shell/seen';
import type { OneClass } from './model';

/** The coach's own words live beside the suggested plan (V6-SCR-17). */
export type OwnPlan = SessionPlan & { own?: string };
export const OWN_MAX = 2000;

export type Course = { /** null while it is on its way or could not be fetched. */ pack: ExpertisePack | null; failed: boolean; retry: () => void };
/** The course of the coach's subject. Some are files of their own, fetched when first needed. One that cannot be fetched is said to have failed: the general course is
 *  never shown in its place (only a subject that has no course of its own uses the general one). */
export function useCourse(): Course {
  const subject = v6Course(useLook().coach.subject), [read, setRead] = useState<{ subject: string; pack: ExpertisePack | null } | null>(null), [again, setAgain] = useState(0);
  useEffect(() => {
    let live = true; setRead(now => (now?.pack ? now : null));
    void loadPackResult(subject).then(r => { if (live) setRead({ subject, pack: r.fellBack === 'load-failed' || r.fellBack === 'code-mismatch' ? null : r.pack }); });
    return () => { live = false; };
  }, [subject, again]);
  const mine = read?.subject === subject ? read : null;
  return { pack: mine?.pack ?? null, failed: !!mine && !mine.pack, retry: useCallback(() => setAgain(n => n + 1), []) };
}
/** What the coach saved and put aside (V6-R-38), read once and again after a save. It only ranks ideas, so a failed read ranks nothing. */
const histories = new Map<string, Promise<IdeaHistory>>();
export function useIdeaHistory(userId: string): IdeaHistory | null {
  const [read, setRead] = useState<{ userId: string; history: IdeaHistory } | null>(null);
  useEffect(() => {
    if (!userId) return; let live = true;
    const known = histories.get(userId) ?? loadIdeaHistory(supabase as never, userId).then(r => { if (!r.ok) histories.delete(userId); return r.history; }); histories.set(userId, known);
    void known.then(history => { if (live) setRead({ userId, history }); });
    return () => { live = false; };
  }, [userId]);
  return read?.userId === userId ? read.history : null;
}
/** The idea of the day, the same on every screen that shows it. */
export function useIdea(userId: string): Course & { idea: Activity | null; ready: boolean } {
  const course = useCourse(), history = useIdeaHistory(userId), ready = !!course.pack && !!history;
  return { ...course, ready, idea: ready ? ideaOf(course.pack!, userId, new Date().toISOString().slice(0, 10), history!) : null };
}
export function suggestedPlan(pack: ExpertisePack, c: OneClass): SessionPlan | null {
  const minutes = Math.min(240, Math.max(10, Math.round((Date.parse(c.session.ends_at) - Date.parse(c.session.starts_at)) / 60_000)));
  try { return buildPlan({ pack: todaySafePack(pack), minutes, batchId: c.batchId, sessionId: c.id }); } catch { return null; } // nothing safe for this subject yet
}
type SavedPlan = { plan: OwnPlan | null; version: number };
/** The last read plan of each class, in memory and for one coach: a plan screen opens without a connection once its class was seen. */
let known: { owner: string; plans: Map<string, SavedPlan> } = { owner: '', plans: new Map() };
seen.onForget(() => { known = { owner: '', plans: new Map() }; });
export function useLesson(c: OneClass | null) {
  const auth = useAuth(), owner = auth.session?.user.id ?? '', academy = auth.academy?.id ?? '', { pack, failed, retry } = useCourse(), id = c?.id ?? '', onPhone = useKept('plan', id);
  const [read, setRead] = useState<(SavedPlan & { id: string; refused: string | null; failed: boolean }) | null>(null), [again, setAgain] = useState(0);
  if (known.owner !== owner) known = { owner, plans: new Map() };
  useEffect(() => {
    if (!id || !supabase) return; let live = true; const { plans } = known;
    void (async () => {
      const kept = await queuedPlan(owner, academy, id), waits = kept?.state === 'waiting' ? kept : null;
      const tell = () => { const got = plans.get(id); if (live) setRead({ id, plan: waits?.plan ?? got?.plan ?? null, version: got?.version ?? waits?.base ?? 0, refused: kept && !waits ? kept.plan.own ?? '' : null, failed: !got && !waits }); };
      if (waits || plans.has(id)) tell(); // at once: without a connection the read below takes seconds to give up
      const r = await loadSessionPlan(supabase as never, id); if (r.ok) plans.set(id, { plan: (r.saved?.plan as OwnPlan | undefined) ?? null, version: r.saved?.version ?? 0 }); tell();
    })();
    return () => { live = false; };
  }, [id, again, owner, academy, onPhone]);
  const mine = read?.id === id ? read : null, saved = mine?.plan ?? null;
  const plan: OwnPlan | null = pack && c ? (saved?.stages?.length ? saved : suggestedPlan(pack, c)) : null;
  return { pack, plan, own: saved?.own ?? '', /** The saved version these words stand on. */ version: mine?.version ?? 0, /** Words the server refused later: shown again for the coach to save. */ refused: mine?.refused ?? null, ready: !!pack && !!mine, failed: failed || !!mine?.failed, retry: () => { setAgain(n => n + 1); if (failed) retry(); } };
}
/** Keeps the coach's own words for this class, with the suggested steps beside them. 'kept': no connection, it goes by itself later. Throws a refusal. */
export async function saveOwn(who: { owner: string; academy: string }, pack: ExpertisePack, c: OneClass, plan: OwnPlan | null, own: string, version: number): Promise<'saved' | 'kept'> {
  const base: OwnPlan = plan ?? { pack: pack.code, curriculumVersion: pack.version, templateId: '', title: '', objective: '', minutes: 0, stages: [], materials: [], observe: [] };
  return keepPlan({ ...who, session: c.id, batch: c.batchId, plan: { ...base, batchId: c.batchId, sessionId: c.id, own: own.trim() } as OwnPlan, base: version });
}
export function withIdea(plan: OwnPlan, idea: Activity, pack: ExpertisePack): OwnPlan {
  return planHasIdea(plan, idea) ? plan : { ...addActivityToPlan(plan, idea, pack), ...(plan.own ? { own: plan.own } : {}) };
}
export async function addIdea(pack: ExpertisePack, c: OneClass, idea: Activity): Promise<boolean> {
  if (!supabase) return false;
  const read = await loadSessionPlan(supabase as never, c.id); if (!read.ok) return false; // never save over a plan that could not be read
  const saved = read.saved?.plan as OwnPlan | undefined, suggested = suggestedPlan(pack, c), plan = saved?.stages?.length ? saved : suggested && saved?.own ? { ...suggested, own: saved.own } : suggested;
  if (!plan) return false;
  if (planHasIdea(plan, idea)) return true;
  try { return (await savePlan(supabase as never, withIdea(plan, idea, pack), 'approved')).ok; } catch { return false; }
}
export const ideaOf = (pack: ExpertisePack, coachId: string, date: string, history: IdeaHistory): Activity | null => pickTryThis({ pack: todaySafePack(pack), coachId, date, history });
export const keepIdea = async (id: string, date: string) => { const ok = !!supabase && (await saveIdeaState(supabase as never, id, 'saved', date)).ok; if (ok) histories.clear(); return ok; };

/** "3–12": the ages a plan's lesson was written for. */
export function agesOf(pack: ExpertisePack, plan: SessionPlan): string {
  const bands = pack.sessionTemplates.find(t => t.id === plan.templateId)?.ageBands ?? []; if (!bands.length) return '';
  const all = bands.flatMap(b => b.replace('+', '').split('-').map(Number)), low = Math.min(...all), high = Math.max(...all);
  return bands.includes('13+') ? `${low}+` : `${low}–${high}`;
}

/** The line under the roadmap's name. Outside the four subjects V6 draws it is the one that names no other subject's skills. */
export const roadLine = (coach: { subject: string; home: string }) => `today.road-line-${drawnSubject(coach.subject) ? coach.home : 'football'}` as AppTextKey;
/** The four subjects V6 draws and words itself. */
export const DRAWN: readonly string[] = ['drawing', 'phonetics', 'gymnastics', 'football'];
/** Phonetics lessons in the order of V6's four weeks (sounds, blending, vowels, story); the other subjects' weeks already hold the right lessons. */
const LESSONS: Record<string, string[][]> = { phonetics: [['ph-listen-discover', 'ph-letter-sounds'], ['ph-blending'], ['ph-rhyme-time', 'ph-story-sounds'], ['ph-bring-together']] };
/** The four weeks as V6 names them (the same lines as the page parents see), or the course's own names for a subject V6 does not draw. */
export function fourWeeks(pack: ExpertisePack, lib: Library): { theme: string; templateIds: string[] }[] {
  const weeks = pack.roadmaps[0]?.weeks ?? [], known = new Set(pack.sessionTemplates.map(t => t.id));
  return Array.from({ length: 4 }, (_, i) => {
    const w = weeks[Math.min(i, weeks.length - 1)], own = LESSONS[pack.code]?.[i]?.filter(id => known.has(id));
    return { theme: DRAWN.includes(pack.code) ? lib.text(`profprev.week-${i + 1}-${pack.code}` as AppTextKey) : w.theme, templateIds: own?.length ? own : [...w.templateIds] };
  });
}
/** Confirms the four weeks for one class; parents of that class then see their names in their app. */
export async function confirmCourse(pack: ExpertisePack, weeks: { theme: string; templateIds: string[] }[], batchId: string, now: Date): Promise<boolean> {
  const roadmap: MonthRoadmap = { batchId, pack: pack.code, variantId: pack.roadmaps[0]?.id ?? '', curriculumVersion: pack.version, title: pack.copy.roadmapTitle, weeks: weeks.map(w => ({ ...w, sessions: [] })) };
  return (await shareRoadmapPath(supabase as never, approveRoadmapPath(emptyPath(batchId), roadmap, pack, now).path)).ok;
}
