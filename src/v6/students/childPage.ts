// What a child's page (V6.6-CHG-49) takes from the memory and the timetable. Pure.
import type { ClassMemoryRow } from '../../contracts/classReview';
import type { ClassDay, KnownChild } from '../memory';

type Dated = { id: string; batch_id: string; starts_at: string; ends_at?: string; status?: string };
/** The class dates that count for this child: of the classes they are in, and any other on which something was noted about them. */
export const daysOf = (days: readonly ClassDay[], child: string, batches: readonly string[]): ClassDay[] => days.filter(d => batches.includes(d.batch) || d.notes.some(n => n.student === child));
const held = <S extends Dated>(sessions: readonly S[], batches: readonly string[]) => sessions.filter(s => batches.includes(s.batch_id) && s.status !== 'cancelled');
/** When a child was in a class; whole days in the academy's time, both included. */
export type Stay = { batch_id: string; starts_on: string; ends_on: string | null };
/** Their class that began last: a moment recorded from the child's page belongs to it. Never one held before they joined it, or after they left. `day`: the date of a moment in the academy's time. */
export const lastBegun = <S extends Dated>(sessions: readonly S[], stays: readonly Stay[], now: number, day: (iso: string) => string): S | null => held(sessions, stays.map(e => e.batch_id)).filter(s => Date.parse(s.starts_at) <= now && stays.some(e => e.batch_id === s.batch_id && e.starts_on <= day(s.starts_at) && (!e.ends_on || e.ends_on >= day(s.starts_at)))).sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))[0] ?? null;
export const nextClass = <S extends Dated>(sessions: readonly S[], batches: readonly string[], now: number): S | null => held(sessions, batches).filter(s => Date.parse(s.starts_at) > now).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0] ?? null;
/** The lesson a skill comes up in: the course says it for a whole lesson, never for one activity (V6-GAP-23). */
export const comesUpIn = (skill: string, plan: { title: string; observe: readonly string[] } | null | undefined): string | null => (plan?.observe.some(o => o.trim().toLowerCase() === skill.trim().toLowerCase()) ? plan.title : null);
/** What was recorded with this child and has no line on their page yet ("Kept without a note"). Its title is shown as a line is: no other child is named. */
export const withoutNote = <R extends { id: string; title: string; students: readonly { id: string }[] }>(all: readonly R[], child: string, captures: ReadonlySet<string | null>, shown: (title: string) => string): R[] => all.filter(r => r.students.some(s => s.id === child) && !captures.has(r.id)).map(r => ({ ...r, title: shown(r.title) }));
/** Everybody whose name may stand in a kept line: the list of today, and whoever a line was kept about before. An invited coach's list no longer has a child who left. */
export function everyoneIn(children: readonly KnownChild[], rows: readonly ClassMemoryRow[]): KnownChild[] {
  const all = new Map(children.map(c => [c.id, c]));
  for (const r of rows) for (const n of r.notes) if (n.student && n.student_name && !all.has(n.student)) all.set(n.student, { id: n.student, name: n.student_name, left: true });
  return [...all.values()];
}
