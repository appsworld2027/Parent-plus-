// What one class is taught: its subject, ages, kit and turn in the month, worked out once and read by every screen that shows a lesson, an idea or a month. Pure.
import { courseHeld, pickItem, safeCourse, subjectOfClass, type Activity, type AgeBand, type ExpertisePack, type PackCode, type PastIdea } from '../../curriculum';
import type { AppTextKey } from '../../library';
import { localParts } from '../../classes/model';
import { buildPlan, type SessionPlan } from '../../teaching';
import { bandFor, bandOfBatch, fourWeeks, type BandRows } from './month';

export type FactRows = BandRows & {
  timezone: string; sessions: { id: string; batch_id: string; starts_at: string }[]; /** What the coach said about kit; a class without an answer has none. */ kit?: { batch_id: string; item: string; have: boolean }[];
  /** By class: the subjects of the coach who teaches it, so that everyone who looks at it sees the same lesson. */ subjects?: Record<string, string[]>;
  /** By class: the week names parents were given. */ weeks?: Record<string, string[]>; /** The database can keep an answer about kit. */ asks?: boolean; /** What was said about kit could not be read. */ unread?: boolean; /** By class: when its first course was confirmed. */ started?: Record<string, string>;
};
export type ClassFacts = { course: string; specialisation?: string; ageBand?: AgeBand; equipment?: string[]; /** Kit the coach said it does not have. */ lacks?: string[]; /** The week of the course (from 0), and which class of that week it is. */ week: number; slot: number; /** Classes of the seven days before the course was confirmed: their lessons are not repeated in its first week. */ before?: { week: number; slot: number }[]; /** Week names parents were given. */ given?: string[]; /** What was said about kit could not be read. */ unread?: true };
type Session = { id: string; batch_id: string; starts_at: string; ends_at: string };

const DAY = 86_400_000, WEEKS = 12, EPOCH = Date.UTC(2024, 0, 1) / DAY; // a Monday: the count for a class whose course is not confirmed yet
const dayOf = (iso: string, tz: string) => Date.parse(`${localParts(iso, tz).date}T00:00:00Z`) / DAY;
type Place = { week: number; slot: number };
/** Its place in the course: weeks from the day the course was confirmed, as "Week 1 of 4" on Today counts them, then its order in that week. The size of the week does not count, so adding or moving a class changes
 *  only later classes of that same week; a cancelled date keeps its place. A class before the course was confirmed goes by the calendar, so confirming does not change what was taught. */
function placeOf(rows: FactRows, s: Pick<Session, 'id' | 'batch_id' | 'starts_at'>): Place & { before?: Place[] } {
  const tz = rows.timezone, since = rows.started?.[s.batch_id], begun = (x: { starts_at: string }) => !!since && Date.parse(x.starts_at) >= Date.parse(since);
  const own = rows.sessions.filter(x => x.batch_id === s.batch_id).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at) || a.id.localeCompare(b.id));
  const place = (x: { id: string; starts_at: string }): Place => { const on = begun(x), from = on ? dayOf(since!, tz) : EPOCH, week = Math.floor((dayOf(x.starts_at, tz) - from) / 7), first = from + week * 7;
    return { week: week % WEEKS, slot: Math.max(0, own.filter(y => { const d = dayOf(y.starts_at, tz); return begun(y) === on && d >= first && d < first + 7; }).findIndex(y => y.id === x.id)) }; };
  const here = place(s); if (!begun(s) || here.week) return here;
  const start = Date.parse(since!), before = own.filter(x => { const at = Date.parse(x.starts_at); return at < start && at >= start - 7 * DAY; }).map(place); return before.length ? { ...here, before } : here;
}
/** `subjects`: the viewer's own, the main one first; used only while the class's coach is not known. */
export const classFacts = (rows: FactRows, subjects: readonly string[], s: Pick<Session, 'id' | 'batch_id' | 'starts_at'>): ClassFacts => ({ ...batchFacts(rows, subjects, s.batch_id, new Date(s.starts_at)), ...placeOf(rows, s) });
/** The same for a class as a whole, where no one date is meant: its month, its skills. */
export function batchFacts(rows: FactRows, subjects: readonly string[], batch: string, now: Date): ClassFacts {
  const about = subjectOfClass({ className: rows.batches.find(b => b.id === batch)?.name, subjects: rows.subjects?.[batch]?.length ? rows.subjects[batch] : subjects }), said = (rows.kit ?? []).filter(k => k.batch_id === batch), kit = said.filter(k => k.have).map(k => k.item), lacks = rows.unread ? ['mats'] : said.filter(k => !k.have).map(k => k.item); // not read: as if there were none, never "nothing was said"
  return { course: about.code, ...(about.specialisation ? { specialisation: about.specialisation } : {}), ageBand: bandOfBatch(rows, batch, localParts(now.toISOString(), rows.timezone).date), ...(kit.length ? { equipment: kit } : {}), ...(lacks.length ? { lacks } : {}), ...(rows.unread ? { unread: true as const } : {}), ...(rows.weeks?.[batch]?.length ? { given: rows.weeks[batch] } : {}), week: 0, slot: 0 };
}
/** No class to go by (none planned yet): the coach's main subject, for the youngest it serves. */
export const noClass = (subjects: readonly string[]): ClassFacts => ({ course: subjectOfClass({ subjects }).code, week: 0, slot: 0 });
export const what = (f: ClassFacts) => ({ specialisation: f.specialisation, ageBand: f.ageBand, equipment: f.equipment, lacks: f.lacks });

/** Everything of the course this class may be shown. */
export const offeredTo = (pack: ExpertisePack, f: ClassFacts): ExpertisePack => safeCourse(pack, what(f));
/** The month the lessons follow: the weeks parents were given while they still fit the class, else the one it would be offered now. */
function monthTaught(pack: ExpertisePack, f: ClassFacts): string[][] {
  if (f.given && weeksFit(pack, f, f.given)) { const weeks = f.given.slice(0, 4).map(name => lessonsNamed(pack, name)); if (weeks.every(w => w.length)) return weeks; }
  return fourWeeks(pack, f)?.weeks.map(w => w.templateIds) ?? [];
}
const plans = new WeakMap<ExpertisePack, Map<string, string[][]>>();
/** Which lesson stands at each place of the course. The first class of every week is filled in for all weeks, then the second, and so on, so that no place depends on how many classes a week has. A place takes a
 *  lesson of its week not used yet, then one not used at all, then the one used longest ago or longest to come. In the first four weeks
 *  a second class of the week stays with the month's own lessons, so nobody is taken far ahead. */
function lessonId(pack: ExpertisePack, f: ClassFacts): string | null {
  const course = offeredTo(pack, { ...f, ageBand: bandFor(pack, f.ageBand) }), all = course.sessionTemplates; if (!all.length) return null;
  const key = JSON.stringify([what(f), f.given]), known = plans.get(pack) ?? plans.set(pack, new Map()).get(pack)!, slots = known.get(key) ?? known.set(key, []).get(key)!;
  const may = new Set(all.map(t => t.id)), month = monthTaught(pack, f).map(w => w.filter(id => may.has(id))), order = [...new Set([...month.flat(), ...all.map(t => t.id)])];
  const inMonth = new Set(month.flat()), mine = new Set(all.filter(t => t.tags?.specialisations?.some(s => s.toLowerCase() === f.specialisation?.toLowerCase())).map(t => t.id));
  while (slots.length <= f.slot) {
    const row: string[] = []; slots.push(row);
    for (let week = 0; week < WEEKS; week++) {
      const themed = month.length ? month[week % month.length] : [], gap = (id: string) => Math.min(...slots.flatMap(r => r.map((x, w) => (x === id ? Math.min(Math.abs(w - week), WEEKS - Math.abs(w - week)) : Infinity))), Infinity);
      const score = (id: string) => { const g = gap(id); return (row !== slots[0] && slots[0][(week + 1) % WEEKS] === id ? -500 /* next week opens with it */ : 0) + (g === 0 ? -1000 : g === Infinity ? 100 : g) + (themed.includes(id) && (g === Infinity || (slots.length > 1 && g > 1)) ? 200 : 0) + (g > 1 && mine.has(id) ? 20 : 0) + (g > 1 && g !== Infinity && week < 4 && inMonth.has(id) ? 50 : 0); };
      row.push(order.reduce((best, id) => (score(id) > score(best) ? id : best)));
    }
  }
  if (!f.before?.length) return slots[f.slot][f.week];
  // The first week after confirming: its places in order, without what the class had in the week before.
  const { before, ...now } = f, had = new Set(before.map(p => lessonId(pack, { ...now, ...p, given: undefined }))), week: string[] = [];
  for (let slot = 0; week.length <= f.slot && slot < order.length + before.length; slot++) { const id = lessonId(pack, { ...now, week: 0, slot })!; if (!had.has(id) && !week.includes(id)) week.push(id); }
  return week[f.slot] ?? slots[f.slot][0];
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
const isMat = (e: string) => /^(yoga )?mats?$/i.test(e.trim());
/** The one question about kit (V6-R-37): mats, where something shown now takes them for granted; else the least that would open another lesson for this class. Empty: nothing waits for kit, or the coach
 *  said the class does not have it. A skill can wait for mats its lesson does not list (a kick), so they are always tried. */
export function kitToAsk(pack: ExpertisePack, f: ClassFacts): string[] {
  if (!pack.physical) return []; const now = offeredTo(pack, f), have = f.equipment ?? [], lacks = f.lacks ?? [], settled = [...have, ...lacks, ...(pack.basicKit ?? [])].some(isMat);
  if (!settled && [...now.sessionTemplates, ...now.activities].some(x => x.equipment.some(isMat))) return ['mats'];
  if (!f.ageBand) return []; // without ages no other kit opens anything
  const opens = (id: string, equipment: string[]) => safeCourse(pack, { ...what(f), lacks: undefined, equipment }).sessionTemplates.some(t => t.id === id), shown = new Set(now.sessionTemplates.map(t => t.id));
  const mine = (t: ExpertisePack['sessionTemplates'][number]) => !t.tags?.specialisations?.length || t.tags.specialisations.some(s => s.toLowerCase() === f.specialisation?.toLowerCase());
  const waits = pack.sessionTemplates.filter(t => !shown.has(t.id)).map(t => ({ id: t.id, own: mine(t), kit: [...new Set([...t.equipment.map(e => (isMat(e) ? 'mats' : e)), 'mats'])] })).filter(t => opens(t.id, [...have, ...t.kit]))
    .map(t => ({ own: t.own, kit: t.kit.filter(e => !opens(t.id, [...have, ...t.kit.filter(x => x !== e)])) }))
    .filter(t => t.own || t.kit.every(isMat)).map(t => t.kit); // ribbons only where the class is rhythmic gymnastics; mats serve every kind
  return waits.filter(kit => kit.length && !kit.some(e => lacks.some(x => x === e.toLowerCase() || (isMat(x) && isMat(e))))).sort((a, b) => a.length - b.length)[0] ?? [];
}
/** The lessons a week's name stands for: of the weeks the course names so, else the lesson with that title. */
const lessonsNamed = (pack: ExpertisePack, name: string): string[] => { const weeks = pack.roadmaps.flatMap(r => r.weeks.filter(w => w.theme === name).map(w => w.templateIds)); return weeks.length ? [...new Set(weeks.flat())] : pack.sessionTemplates.filter(t => t.title === name).map(t => t.id); };
/** Whether weeks given to parents earlier still fit a class: not when no lesson a week is named after may be shown to it any more. Names the course does not know say nothing. */
export function weeksFit(pack: ExpertisePack, f: ClassFacts, given: readonly string[]): boolean {
  if (f.unread) return true; // a read that failed is no reason to alarm the owner
  const now = offeredTo(pack, f), ids = new Set(now.sessionTemplates.map(t => t.id)), themes = new Set(now.roadmaps.flatMap(r => r.weeks.map(w => w.theme)));
  return given.every(name => { if (themes.has(name)) return true; const about = [...pack.roadmaps.flatMap(r => r.weeks.filter(w => w.theme === name).map(w => w.templateIds[0])), ...pack.sessionTemplates.filter(t => t.title === name).map(t => t.id)]; return !about.length || about.some(id => ids.has(id)); });
}
export const ideaOf = (pack: ExpertisePack, f: ClassFacts, coachId: string, date: string, history: readonly PastIdea[]): Activity | null => pickItem(pack, 'activities', { coachId, date, ...what(f), history }).item;
/** Up to three more for Ideas (V6-SCR-19), each once: neither the idea of the day nor one the coach saved, because those stand on the page already. Fewer, or none, where the course has no more for this class. */
export function moreIdeas(pack: ExpertisePack, f: ClassFacts, coachId: string, date: string, history: readonly PastIdea[], day: Activity | null): Activity[] {
  const seen = new Set([...(day ? [day.id] : []), ...history.filter(h => h.state === 'saved' || h.savedOn).map(h => h.id)]), out: Activity[] = [];
  while (out.length < 3) { const left = { ...pack, activities: pack.activities.filter(a => !seen.has(a.id)) }, next = left.activities.length ? ideaOf(left, f, coachId, date, history) : null; if (!next) break; seen.add(next.id); out.push(next); }
  return out;
}
/** The course whose words and lessons are shown: one nobody has read yet shows the general lessons, so it has their title and line too. */
const shownCourse = (course: string) => (courseHeld(course as PackCode) ? 'general' : course);
/** The roadmap's name and the line under it (V6-SCR-20), written for each course in the library. */
export const roadTitle = (course: string) => `roadmap.title-${shownCourse(course)}` as AppTextKey;
export const roadLine = (course: string) => `today.road-line-${shownCourse(course)}` as AppTextKey;
