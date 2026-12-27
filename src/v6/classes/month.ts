// Which four weeks of a course a class gets. Pure.
import { agesOfClass, safeCourse, type AgeBand, type ExpertisePack } from '../../curriculum/lessons';

export type Month = { id: string; title: string; weeks: { theme: string; templateIds: string[] }[] };
export const BANDS = ['3-5', '6-8', '9-12', '13+'] as const satisfies readonly AgeBand[];
/** Ages nobody said count as the youngest the course serves. In a movement subject they stay unknown, because there the picker's own safety rules are stricter still. */
export const bandFor = (pack: ExpertisePack, band?: AgeBand): AgeBand | undefined => band ?? (pack.physical ? undefined : BANDS.find(b => pack.sessionTemplates.some(t => t.ageBands.includes(b))));
type About = { ageBand?: AgeBand; equipment?: string[]; lacks?: string[]; specialisation?: string };
const LEVELS = ['beginner', 'intermediate', 'advanced'];
/** Every month of the course that fits this class, in its own words and with only lessons it may be shown: those for beginners first. Ages not known count as the youngest the course serves. A month that is one lesson four times over is none. */
export function monthsFor(pack: ExpertisePack, facts: About = {}): Month[] {
  const { equipment, lacks, specialisation } = facts, level = (r: ExpertisePack['roadmaps'][number]) => (r.levels ? Math.min(...r.levels.map(l => LEVELS.indexOf(l))) : 0);
  return safeCourse(pack, { ageBand: bandFor(pack, facts.ageBand), equipment, lacks, specialisation }).roadmaps.filter(r => r.weeks.length && r.weeks.every(w => w.templateIds.length) && new Set(r.weeks.flatMap(w => w.templateIds)).size > 1)
    .map((r, i) => ({ r, i })).sort((a, b) => level(a.r) - level(b.r) || a.i - b.i).map(({ r }) => ({ id: r.id, title: r.title, weeks: r.weeks.slice(0, 4).map(w => ({ theme: w.theme, templateIds: [...w.templateIds] })) }));
}
/** The first of them. null: none fits, so none is offered. */
export const fourWeeks = (pack: ExpertisePack, facts: About = {}): Month | null => monthsFor(pack, facts)[0] ?? null;
export type BandRows = { batches: { id: string; name: string }[]; students: { id: string; age_years?: number | null; archived_at?: string | null }[]; enrolments: { student_id: string; batch_id: string; starts_on: string; ends_on: string | null }[]; /** By class: the age group the coach said. */ ages?: Record<string, AgeBand> };
/** From the class's name and the children in it that day, else what the coach said about the class; undefined when not known. A child known to be younger than was said counts. */
export function bandOfBatch(rows: BandRows, batch: string, today: string): AgeBand | undefined {
  const inIt = new Set(rows.enrolments.filter(e => e.batch_id === batch && e.starts_on <= today && (!e.ends_on || e.ends_on >= today)).map(e => e.student_id));
  const ages = rows.students.filter(s => !s.archived_at && inIt.has(s.id)).map(s => s.age_years), told = agesOfClass({ className: rows.batches.find(b => b.id === batch)?.name, studentAges: ages }), said = rows.ages?.[batch]; if (told || !said) return told;
  const known = ages.filter((a): a is number => typeof a === 'number'), young = known.length ? agesOfClass({ studentAges: [Math.min(...known)] }) : undefined; return BANDS.find(b => b === said || b === young);
}
