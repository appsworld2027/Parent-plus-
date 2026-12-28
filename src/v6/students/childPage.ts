// What a child's page (V6.6-CHG-49) takes from the memory and the timetable. Pure.
import type { ClassDay } from '../memory';

type Dated = { id: string; batch_id: string; starts_at: string; ends_at?: string; status?: string };
/** The class dates that count for this child: of the classes they are in, and any other on which something was noted about them. */
export const daysOf = (days: readonly ClassDay[], child: string, batches: readonly string[]): ClassDay[] => days.filter(d => batches.includes(d.batch) || d.notes.some(n => n.student === child));
const held = <S extends Dated>(sessions: readonly S[], batches: readonly string[]) => sessions.filter(s => batches.includes(s.batch_id) && s.status !== 'cancelled');
/** Their class that began last: a moment recorded from the child's page belongs to it. */
export const lastBegun = <S extends Dated>(sessions: readonly S[], batches: readonly string[], now: number): S | null => held(sessions, batches).filter(s => Date.parse(s.starts_at) <= now).sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))[0] ?? null;
export const nextClass = <S extends Dated>(sessions: readonly S[], batches: readonly string[], now: number): S | null => held(sessions, batches).filter(s => Date.parse(s.starts_at) > now).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0] ?? null;
/** The lesson a skill comes up in: the course says it for a whole lesson, never for one activity (V6-GAP-23). */
export const comesUpIn = (skill: string, plan: { title: string; observe: readonly string[] } | null | undefined): string | null => (plan?.observe.some(o => o.trim().toLowerCase() === skill.trim().toLowerCase()) ? plan.title : null);
