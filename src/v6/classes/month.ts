// Which four weeks of a course a class gets. Pure.
import { agesOfClass, safeCourse, type AgeBand, type ExpertisePack } from '../../curriculum';

export type Month = { id: string; title: string; weeks: { theme: string; templateIds: string[] }[] };
export const BANDS = ['3-5', '6-8', '9-12', '13+'] as const satisfies readonly AgeBand[];
/** Ages nobody said count as the youngest the course serves. In a movement subject they stay unknown, because there the picker's own safety rules are stricter still. */
export const bandFor = (pack: ExpertisePack, band?: AgeBand): AgeBand | undefined => band ?? (pack.physical ? undefined : BANDS.find(b => pack.sessionTemplates.some(t => t.ageBands.includes(b))));
// "Mats", "mat" and "yoga mat" are one thing, as in the picker.
const kitWord = (e: string) => { const w = e.trim().toLowerCase(); return /^(yoga )?mats?$/.test(w) ? 'mats' : w; };
/** The course without anything that needs kit the coach said the class does not have, also where the course takes that kit for granted. */
export function without(pack: ExpertisePack, lacks: readonly string[] | undefined): ExpertisePack {
  if (!lacks?.length) return pack; const no = new Set(lacks.map(kitWord)), ok = (x: { equipment: string[] }) => !x.equipment.some(e => no.has(kitWord(e)));
  return { ...pack, sessionTemplates: pack.sessionTemplates.filter(ok), activities: pack.activities.filter(ok), basicKit: pack.basicKit?.filter(e => !no.has(kitWord(e))) };
}
/** The first month that fits this class, in the course's own words, with only lessons it may be shown. Ages not known count as the youngest the course serves. null: none fits, or it would be one lesson four times over, so none is offered. */
export function fourWeeks(pack: ExpertisePack, facts: { ageBand?: AgeBand; equipment?: string[]; lacks?: string[]; specialisation?: string } = {}): Month | null {
  const { equipment, specialisation } = facts, ageBand = bandFor(pack, facts.ageBand), months = safeCourse(without(pack, facts.lacks), { ageBand, equipment, specialisation }).roadmaps.filter(r => r.weeks.length && r.weeks.every(w => w.templateIds.length) && new Set(r.weeks.flatMap(w => w.templateIds)).size > 1);
  const m = months.find(r => !r.levels || r.levels.includes('beginner')) ?? months[0];
  return m ? { id: m.id, title: m.title, weeks: m.weeks.slice(0, 4).map(w => ({ theme: w.theme, templateIds: [...w.templateIds] })) } : null;
}
/** The month as a page describes it, before there is a class to ask about its kit: by age, with the kit the course is made for. Each lesson still waits for the kit of its class. */
export const monthForPage = (pack: ExpertisePack, ageBand?: AgeBand) => fourWeeks(pack, { ageBand, equipment: [...new Set(pack.sessionTemplates.flatMap(t => t.equipment))] });
export type BandRows = { batches: { id: string; name: string }[]; students: { id: string; age_years?: number | null; archived_at?: string | null }[]; enrolments: { student_id: string; batch_id: string; starts_on: string; ends_on: string | null }[]; /** By class: the age group the coach said. */ ages?: Record<string, AgeBand> };
/** From the class's name and the children in it that day, else what the coach said about the class; undefined when not known. A child known to be younger than was said counts. */
export function bandOfBatch(rows: BandRows, batch: string, today: string): AgeBand | undefined {
  const inIt = new Set(rows.enrolments.filter(e => e.batch_id === batch && e.starts_on <= today && (!e.ends_on || e.ends_on >= today)).map(e => e.student_id));
  const ages = rows.students.filter(s => !s.archived_at && inIt.has(s.id)).map(s => s.age_years), told = agesOfClass({ className: rows.batches.find(b => b.id === batch)?.name, studentAges: ages }), said = rows.ages?.[batch]; if (told || !said) return told;
  const known = ages.filter((a): a is number => typeof a === 'number'), young = known.length ? agesOfClass({ studentAges: [Math.min(...known)] }) : undefined; return BANDS.find(b => b === said || b === young);
}
