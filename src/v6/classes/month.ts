// Which four weeks of a course a class gets. Pure.
import type { AgeBand, ExpertisePack } from '../../curriculum';
import { agesOfClass } from '../../curriculum/classFacts';

export type Month = { id: string; title: string; weeks: { theme: string; templateIds: string[] }[] };
const AGES: readonly AgeBand[] = ['3-5', '6-8', '9-12', '13+'];
/** The first month made for these ages, in the course's own words, with only the lessons that fit them. Ages not known count as the youngest the course has a month for: the careful
 *  answer. null: no month of this course fits, so none is offered. */
export function fourWeeks(pack: ExpertisePack, band?: AgeBand): Month | null {
  const age = band ?? AGES.find(b => pack.roadmaps.some(r => r.ageBands.includes(b))); if (!age) return null;
  const fits = new Set(pack.sessionTemplates.filter(t => t.ageBands.includes(age)).map(t => t.id));
  const months = pack.roadmaps.filter(r => r.ageBands.includes(age)).map(r => ({ first: !r.levels || r.levels.includes('beginner'), id: r.id, title: r.title, weeks: r.weeks.slice(0, 4).map(w => ({ theme: w.theme, templateIds: w.templateIds.filter(id => fits.has(id)) })) }))
    .filter(m => m.weeks.length > 0 && m.weeks.every(w => w.templateIds.length > 0));
  const m = months.find(x => x.first) ?? months[0];
  return m ? { id: m.id, title: m.title, weeks: m.weeks } : null;
}
type Rows = { batches: { id: string; name: string }[]; students: { id: string; age_years?: number | null; archived_at?: string | null }[]; enrolments: { student_id: string; batch_id: string; starts_on: string; ends_on: string | null }[] };
/** From the class's name and the children in it today; undefined when not known. */
export function bandOfBatch(rows: Rows, batch: string, today: string): AgeBand | undefined {
  const inIt = new Set(rows.enrolments.filter(e => e.batch_id === batch && (!e.ends_on || e.ends_on >= today)).map(e => e.student_id));
  return agesOfClass({ className: rows.batches.find(b => b.id === batch)?.name, studentAges: rows.students.filter(s => !s.archived_at && inIt.has(s.id)).map(s => s.age_years) });
}
