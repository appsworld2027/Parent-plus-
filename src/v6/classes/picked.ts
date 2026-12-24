// What one class is taught: its subject, ages, kit and turn in the month, worked out once and read by every screen that shows a lesson, an idea or a month. Pure.
import { pickItem, pickLesson, safeCourse, subjectOfClass, type Activity, type AgeBand, type ExpertisePack, type PastIdea } from '../../curriculum';
import { localParts } from '../../classes/model';
import { buildPlan, planHasIdea, type SessionPlan } from '../../teaching';
import { bandFor, bandOfBatch, fourWeeks, without, type BandRows } from './month';

export type FactRows = BandRows & {
  timezone: string; sessions: { id: string; batch_id: string; starts_at: string }[]; /** What the coach said about kit; a class without an answer has none. */ kit?: { batch_id: string; item: string; have: boolean }[];
  /** By class: the subjects of the coach who teaches it, so that everyone who looks at it sees the same lesson. */ subjects?: Record<string, string[]>;
  /** The database can keep an answer about kit. */ asks?: boolean; /** By class: when its first course was confirmed. */ started?: Record<string, string>;
};
export type ClassFacts = { course: string; specialisation?: string; ageBand?: AgeBand; equipment?: string[]; /** Kit the coach said it does not have. */ lacks?: string[]; /** How many lessons came before this one, and how many a week holds. */ turn: number; perWeek: number };
type Session = { id: string; batch_id: string; starts_at: string; ends_at: string };

const DAY = 86_400_000, WEEKS = 12, EPOCH = Date.UTC(2024, 0, 1) / DAY; // a Monday: the count for a class whose course is not confirmed yet
const dayOf = (iso: string, tz: string) => Date.parse(`${localParts(iso, tz).date}T00:00:00Z`) / DAY;
/** The turn counts weeks from the day the course was confirmed, as "Week 1 of 4" on Today does. A cancelled date keeps its place, so no other lesson moves. */
function turnOf(rows: FactRows, s: Pick<Session, 'id' | 'batch_id' | 'starts_at'>): { turn: number; perWeek: number } {
  const tz = rows.timezone, day = dayOf(s.starts_at, tz), since = rows.started?.[s.batch_id], from = since ? Math.min(dayOf(since, tz), day) : EPOCH, week = Math.floor((day - from) / 7), first = from + week * 7;
  const same = rows.sessions.filter(x => x.batch_id === s.batch_id).filter(x => { const d = dayOf(x.starts_at, tz); return d >= first && d < first + 7; }).sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id));
  const perWeek = Math.max(1, same.length); return { turn: (week % WEEKS) * perWeek + Math.max(0, same.findIndex(x => x.id === s.id)), perWeek };
}
/** `subjects`: the viewer's own, the main one first; used only while the class's coach is not known. */
export const classFacts = (rows: FactRows, subjects: readonly string[], s: Pick<Session, 'id' | 'batch_id' | 'starts_at'>): ClassFacts => ({ ...batchFacts(rows, subjects, s.batch_id, new Date(s.starts_at)), ...turnOf(rows, s) });
/** The same for a class as a whole, where no one date is meant: its month, its skills. */
export function batchFacts(rows: FactRows, subjects: readonly string[], batch: string, now: Date): ClassFacts {
  const about = subjectOfClass({ className: rows.batches.find(b => b.id === batch)?.name, subjects: rows.subjects?.[batch]?.length ? rows.subjects[batch] : subjects }), said = (rows.kit ?? []).filter(k => k.batch_id === batch), kit = said.filter(k => k.have).map(k => k.item), lacks = said.filter(k => !k.have).map(k => k.item);
  return { course: about.code, ...(about.specialisation ? { specialisation: about.specialisation } : {}), ageBand: bandOfBatch(rows, batch, localParts(now.toISOString(), rows.timezone).date), ...(kit.length ? { equipment: kit } : {}), ...(lacks.length ? { lacks } : {}), turn: 0, perWeek: 1 };
}
/** No class to go by (none planned yet): the coach's main subject, for the youngest it serves. */
export const noClass = (subjects: readonly string[]): ClassFacts => ({ course: subjectOfClass({ subjects }).code, turn: 0, perWeek: 1 });
const what = (f: ClassFacts) => ({ specialisation: f.specialisation, ageBand: f.ageBand, equipment: f.equipment });

/** Everything of the course this class may be shown. */
export const offeredTo = (pack: ExpertisePack, f: ClassFacts): ExpertisePack => safeCourse(without(pack, f.lacks), what(f));
/** Whether a saved lesson, with the ideas added to it, may still be shown: ages, kit and the subject of a class can change after the coach saved it. */
export function stillFits(pack: ExpertisePack, f: ClassFacts, plan: SessionPlan): boolean {
  if (plan.pack !== pack.code) return false; const now = offeredTo(pack, f), ideas = new Set(now.activities.map(a => a.id));
  return now.sessionTemplates.some(t => t.id === plan.templateId) && !pack.activities.some(a => !ideas.has(a.id) && planHasIdea(plan, a));
}
const orders = new WeakMap<ExpertisePack, Map<string, string[]>>();
/** The lesson of this turn: the month this class is shown, played from its first week, each class taking the next one it has not had. */
function lessonId(pack: ExpertisePack, f: ClassFacts): string | null {
  const key = JSON.stringify([what(f), f.lacks, f.perWeek]), known = orders.get(pack) ?? orders.set(pack, new Map()).get(pack)!, taught = known.get(key) ?? known.set(key, []).get(key)!;
  const month = fourWeeks(pack, f), about = { ...what(f), ageBand: bandFor(pack, f.ageBand) }, course: ExpertisePack = month ? { ...without(pack, f.lacks), roadmaps: [{ ...month, ageBands: ['3-5', '6-8', '9-12', '13+'] }] } : without(pack, f.lacks);
  while (taught.length <= f.turn) { const next = pickLesson(course, { coachId: '', date: '', ...about, week: (Math.floor(taught.length / f.perWeek) % 4) + 1, taught }).item; if (!next) return null; taught.push(next.id); }
  return taught[f.turn];
}
/** null: this course has nothing that may be shown to this class. */
export function planOf(pack: ExpertisePack, f: ClassFacts, s: Session): SessionPlan | null {
  const templateId = lessonId(pack, f); if (!templateId) return null;
  const minutes = Math.min(240, Math.max(10, Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000)));
  // The picker is the one gate; the planner's older one would take allowed kit away again.
  try { return buildPlan({ pack: { ...pack, physical: false }, templateId, minutes, batchId: s.batch_id, sessionId: s.id }); } catch { return null; }
}
/** The course has no lesson for children of this age, whatever the kit: said plainly, never filled with one for another age. */
export const noneForAges = (pack: ExpertisePack, f: ClassFacts): boolean => !!f.ageBand && !safeCourse({ ...pack, physical: false }, { ageBand: f.ageBand }).sessionTemplates.some(t => !pack.physical || t.ageBands.includes(f.ageBand!));
/** The one question about kit (V6-R-37): the least that would open another lesson for this class. Empty: nothing waits for kit, or the coach said the class does not have it. */
export function kitToAsk(pack: ExpertisePack, f: ClassFacts): string[] {
  if (!pack.physical || !f.ageBand) return []; // where ages are not known, kit opens nothing
  const have = f.equipment ?? [], opens = (id: string, equipment: string[]) => safeCourse(pack, { ...what(f), equipment }).sessionTemplates.some(t => t.id === id), now = new Set(offeredTo(pack, f).sessionTemplates.map(t => t.id));
  const mine = (t: ExpertisePack['sessionTemplates'][number]) => !t.tags?.specialisations?.length || t.tags.specialisations.some(s => s.toLowerCase() === f.specialisation?.toLowerCase());
  const waits = pack.sessionTemplates.filter(t => mine(t) && !now.has(t.id) && opens(t.id, [...have, ...t.equipment])).map(t => t.equipment.filter(e => !opens(t.id, [...have, ...t.equipment.filter(x => x !== e)])));
  return waits.filter(kit => kit.length && !kit.some(e => f.lacks?.includes(e.toLowerCase()))).sort((a, b) => a.length - b.length)[0] ?? [];
}
export const ideaOf = (pack: ExpertisePack, f: ClassFacts, coachId: string, date: string, history: readonly PastIdea[]): Activity | null => pickItem(without(pack, f.lacks), 'activities', { coachId, date, ...what(f), history }).item;
