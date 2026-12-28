// What one class is taught: its subject, ages, kit and turn in the month, worked out once and read by every screen that shows a lesson, an idea or a month. Pure.
import { courseHeld, pickItem, safeCourse, subjectOfClass, type Activity, type AgeBand, type ExpertisePack, type PackCode, type PastIdea } from '../../curriculum/lessons';
import type { AppTextKey, Words } from '../../library';
import { localParts } from '../../classes/model';
import { buildPlan, type SessionPlan } from '../../teaching';
import { about as aboutClass, courseOf, lessonOf, offeredTo, wayOf, what, type ClassFacts, type FactRows } from './course';
import { bandOfBatch } from './month';

export { courseOf, inCourse, themeOf, monthOffered, about, offeredTo, weeksFit, what, type Approved, type ClassFacts, type FactRows } from './course';
type Session = { id: string; batch_id: string; starts_at: string; ends_at: string };

/** `subjects`: the viewer's own, the main one first; used only while the class's coach is not known. */
export const classFacts = (rows: FactRows, subjects: readonly string[], s: Pick<Session, 'id' | 'batch_id' | 'starts_at'>): ClassFacts => {
  const way = wayOf(rows, s.batch_id).stops, at = way.findIndex(x => x.id === s.id); return { ...batchFacts(rows, subjects, s.batch_id, new Date(s.starts_at)), ...(at < 0 ? {} : { week: way[at].week, slot: way[at].slot, way, at }) };
};
const said = new Map<string, ReturnType<typeof subjectOfClass>>();
/** Asked for every class on every screen, so an answer is kept. */
function subjectOf(className: string | undefined, subjects: readonly string[]) { const key = JSON.stringify([className, subjects]), known = said.get(key); if (known) return known; const now = subjectOfClass({ className, subjects }); if (said.size > 500) said.clear(); said.set(key, now); return now; }
/** The same for a class as a whole, where no one date is meant: its month, its skills. */
export function batchFacts(rows: FactRows, subjects: readonly string[], batch: string, now: Date): ClassFacts {
  const about = subjectOf(rows.batches.find(b => b.id === batch)?.name, rows.subjects?.[batch]?.length ? rows.subjects[batch] : subjects), said = (rows.kit ?? []).filter(k => k.batch_id === batch), kit = said.filter(k => k.have).map(k => k.item), lacks = rows.unread ? ['mats'] : said.filter(k => !k.have).map(k => k.item) /* not read: as if there were none, never "nothing was said" */, { given, perWeek, stops } = wayOf(rows, batch);
  return { course: about.code, ...(about.specialisation ? { specialisation: about.specialisation } : {}), ageBand: bandOfBatch(rows, batch, localParts(now.toISOString(), rows.timezone).date), ...(kit.length ? { equipment: kit } : {}), ...(lacks.length ? { lacks } : {}), ...(rows.unread ? { unread: true as const } : {}), ...(rows.style ? { style: rows.style } : {}), ...(given.length ? { given } : {}), perWeek, way: stops, over: stops.filter(s => s.at <= now.getTime()).length, block: courseOf(rows, batch, now)?.block ?? 0, week: 0, slot: 0 };
}
/** No class to go by (none planned yet): the coach's main subject, for the youngest it serves. */
export const noClass = (subjects: readonly string[]): ClassFacts => ({ course: subjectOfClass({ subjects }).code, week: 0, slot: 0 });
/** "Make it fit your style": the same lesson, its time shared out differently. Playful is the course as written; Structured gives the main part half of the time to explore, Exam-focused gives it to looking back at the end. */
const inStyle = (pack: ExpertisePack, style?: string): ExpertisePack => { const to = style === 'structured' ? 'main' : style === 'exam' ? 'close' : null; return !to ? pack : { ...pack, sessionTemplates: pack.sessionTemplates.map(t => { const spare = t.stages.some(s => s.kind === to) ? t.stages.filter(s => s.kind === 'explore').reduce((n, s) => n + s.weight / 2, 0) : 0, first = t.stages.findIndex(s => s.kind === to); return !spare ? t : { ...t, stages: t.stages.map((s, i) => ({ ...s, weight: s.kind === 'explore' ? s.weight / 2 : i === first ? s.weight + spare : s.weight })) }; }) }; };
/** null: this course has nothing that may be shown to this class. */
export function planOf(pack: ExpertisePack, f: ClassFacts, s: Session): SessionPlan | null {
  const templateId = lessonOf(pack, f); if (!templateId) return null;
  const minutes = Math.min(240, Math.max(10, Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000)));
  // The picker is the one gate; the planner's older one would take allowed kit away again.
  try { return buildPlan({ pack: { ...inStyle(pack, f.style), physical: false }, templateId, minutes, batchId: s.batch_id, sessionId: s.id }); } catch { return null; }
}
/** The course has no lesson for children of this age, whatever the kit: said plainly, never filled with one for another age. */
export const noneForAges = (pack: ExpertisePack, f: ClassFacts): boolean => !!f.ageBand && !safeCourse({ ...pack, physical: false }, { ageBand: f.ageBand }).sessionTemplates.some(t => !pack.physical || t.ageBands.includes(f.ageBand!));
/** The same for the ideas. The other reason for none is kit or safety, and then the app says that (QA-DEF-13717). */
export const noIdeasForAges = (pack: ExpertisePack, f: ClassFacts): boolean => !!f.ageBand && !pack.activities.some(a => a.ageBands.includes(f.ageBand!));
/** Why there is no idea to try: none for these ages, all put aside by the coach (QA-DEF-14423), or kit and safety. */
export const whyNoIdea = (pack: ExpertisePack, f: ClassFacts, coachId: string, date: string, history: readonly PastIdea[]): AppTextKey => (noIdeasForAges(pack, f) ? 'try.none-for-ages' : ideaOf(pack, f, coachId, date, history.filter(h => h.state !== 'not_relevant')) ? 'try.all-aside' : 'try.nothing-fits-yet');
/** Outside movement older children go on with the course's oldest work: then the app says that it was not written for them (QA-DEF-13613). */
export const madeForYounger = (pack: ExpertisePack, f: ClassFacts): boolean => !pack.physical && !!f.ageBand && !pack.sessionTemplates.some(t => t.ageBands.includes(f.ageBand!));
const isMat = (e: string) => /^(yoga )?mats?$/i.test(e.trim()), anyMat = (e: string) => /^((yoga|thick) )?mats?$/i.test(e.trim());
/** The one question about kit (V6-R-37): mats, where something shown now takes them for granted; else the least that would open another lesson for this class. Empty: nothing waits for kit, or the coach
 *  said the class does not have it. A skill can wait for mats its lesson does not list (a kick), so they are always tried. */
export function kitToAsk(pack: ExpertisePack, f: ClassFacts): string[] {
  if (!pack.physical) return []; const now = offeredTo(pack, f), have = f.equipment ?? [], lacks = f.lacks ?? [], settled = have.some(anyMat) || [...lacks, ...(pack.basicKit ?? [])].some(isMat);
  if (!settled && [...now.sessionTemplates, ...now.activities].some(x => x.equipment.some(isMat))) return ['mats'];
  if (!f.ageBand) return []; // without ages no other kit opens anything
  const opens = (id: string, equipment: string[]) => safeCourse(pack, { ...what(f), lacks: undefined, equipment }).sessionTemplates.some(t => t.id === id), shown = new Set(now.sessionTemplates.map(t => t.id));
  const common = (s: string) => pack.sessionTemplates.filter(x => x.tags?.specialisations?.includes(s)).length * 2 > pack.sessionTemplates.length; // "kids yoga" is most of the yoga course, not a kind of its own
  const mine = (t: ExpertisePack['sessionTemplates'][number]) => !t.tags?.specialisations?.length || t.tags.specialisations.some(s => s.toLowerCase() === f.specialisation?.toLowerCase() || common(s));
  const waits = pack.sessionTemplates.filter(t => !shown.has(t.id)).map(t => ({ id: t.id, own: mine(t), kit: [...new Set([...t.equipment.map(e => (isMat(e) ? 'mats' : e)), 'mats'])] })).filter(t => opens(t.id, [...have, ...t.kit]))
    .map(t => ({ own: t.own, kit: t.kit.filter(e => !opens(t.id, [...have, ...t.kit.filter(x => x !== e)])) }))
    .filter(t => t.own || t.kit.every(anyMat)).map(t => t.kit); // ribbons only where the class is rhythmic gymnastics; mats serve every kind
  return waits.filter(kit => kit.length && !kit.some(e => lacks.some(x => x === e.toLowerCase() || (isMat(x) && anyMat(e))))).sort((a, b) => a.length - b.length)[0] ?? [];
}
/** What the coach saves counts from the next day: a save moves nothing they were shown today (QA-DEF-13574). `>=`: the phone's day can be ahead of `date`. */
const savedToday = (h: PastIdea, date: string) => h.state === 'saved' && h.date >= date;
export const ideaOf = (pack: ExpertisePack, f: ClassFacts, coachId: string, date: string, history: readonly PastIdea[]): Activity | null => pickItem(pack, 'activities', { coachId, date, ...aboutClass(pack, f), history: history.filter(h => !savedToday(h, date)) }).item;
/** Up to three more for Ideas (V6-SCR-19), each once: neither the idea of the day nor one the coach saved, because those stand on the page already. One saved today gives its place to a new one, at the end. Fewer, or none, where the course has no more for this class. */
export function moreIdeas(pack: ExpertisePack, f: ClassFacts, coachId: string, date: string, history: readonly PastIdea[], day: Activity | null): Activity[] {
  const seen = new Set([...(day ? [day.id] : []), ...history.filter(h => (h.state === 'saved' || h.savedOn) && !savedToday(h, date)).map(h => h.id)]), gone = new Set(history.filter(h => savedToday(h, date)).map(h => h.id)), out: Activity[] = [];
  while (out.length < 3) { const left = { ...pack, activities: pack.activities.filter(a => !seen.has(a.id)) }, next = left.activities.length ? ideaOf(left, f, coachId, date, history) : null; if (!next) break; seen.add(next.id); if (!gone.has(next.id)) out.push(next); }
  return out;
}
/** The course whose words and lessons are shown: one nobody has read yet shows the general lessons, so it has their title and line too. */
const shownCourse = (course: string) => (courseHeld(course as PackCode) ? 'general' : course);
/** The roadmap's name and the line under it (V6-SCR-20), written for each course in the library. */
export const roadTitle = (course: string) => `roadmap.title-${shownCourse(course)}` as AppTextKey;
/** Its short form on Today's card, where V6 leaves "A month of" out. */
export const roadCard = (course: string) => `today.road-card-${shownCourse(course)}` as AppTextKey;
export const roadLine = (course: string) => `today.road-line-${shownCourse(course)}` as AppTextKey;
/** How to run an activity: what to get ready comes first, then its steps. The line under its title says what it is, not what it needs (V6-SCR-18, QA-DEF-14002). */
export const stepsOf = (a: { preparation: readonly string[]; steps: readonly string[] }, t: Words): string[] => { const what = a.preparation.filter(x => !/^(None|No materials)\.$/.test(x.trim())).join(' '); return [...(what ? [t('try.get-ready', { what })] : []), ...a.steps]; };
