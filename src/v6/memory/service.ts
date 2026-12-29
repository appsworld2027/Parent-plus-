// Reads the memory: class dates, a child's lines, the coach's own. Row security and the functions decide who gets what (an owner also the class and student lines of a staff coach, never My teaching).
import { supabase } from '../../auth/client';
import type { ClassMemoryRow, MyTeachingRow, StudentMemoryRow } from '../../contracts/classReview';
import { loadRoster } from '../../roster/service';
import type { ReviewData } from '../outbox/review';
import type { KnownChild } from './names';
import { PAGE, type MemoryRow } from './rules';

type Paged = { class_memory: ClassMemoryRow; student_memory: StudentMemoryRow; my_teaching: MyTeachingRow };
/** At most this many pages: a thousand class dates, more than two years of daily classes. */
const PAGES = 5;
/** Every row, page after page. Rows of one moment always come together, so the last row's time is where the next page begins. */
export async function pages<R>(read: (before: string | null) => Promise<R[]>, at: (row: R) => string, size = PAGE, most = PAGES): Promise<R[]> {
  const all: R[] = []; let before: string | null = null;
  for (let i = 0; i < most; i++) { const got = await read(before); all.push(...got); if (got.length < size) break; const next = at(got[got.length - 1]); if (next === before) break; before = next; }
  return all;
}
const ask = async <F extends keyof Paged>(name: F, args: Record<string, unknown>): Promise<Paged[F][]> => { if (!supabase) throw new Error('Client unavailable'); const r = await supabase.rpc(name, args); if (r.error) { if (NOT_THERE.includes(String(r.error.code))) return []; throw r.error; } return (r.data ?? []) as Paged[F][]; };
/** A server without the tables of V6.6: nothing was kept there. */
const NOT_THERE = ['42P01', '42883', 'PGRST202', 'PGRST205'];
/** `batch` null: every class the coach may read. */
export const loadClasses = (academy: string, batch: string | null) => pages(before => ask('class_memory', { p_academy: academy, p_batch: batch, p_before: before, p_limit: PAGE }), r => r.starts_at);
export const loadChild = (academy: string, student: string) => pages(before => ask('student_memory', { p_academy: academy, p_student: student, p_before: before, p_limit: PAGE }), r => r.starts_at);
export const loadTeaching = (academy: string) => pages(before => ask('my_teaching', { p_academy: academy, p_before: before, p_limit: PAGE }), r => r.at);
/** Everybody the academy knows today, for the rule about names. */
export const loadKnown = async (academy: string): Promise<KnownChild[]> => (await loadRoster(academy)).students.map(s => ({ id: s.id, name: s.name, ...((s as { archived_at?: string | null }).archived_at && { left: true }) }));
export async function deleteReview(review: string): Promise<{ /** Shared pictures of this class that stay with parents until they are taken back. */ pictures: number }> { if (!supabase) throw new Error('Client unavailable'); const r = await supabase.rpc('delete_class_review', { p_review: review }); if (r.error) throw r.error; return r.data as { pictures: number }; }

/** What waits on this phone, put into what was read, so that a coach without a connection sees their review where it will stand. A refused one is not shown as saved. */
export function withWaiting(rows: readonly ClassMemoryRow[], waiting: readonly (ReviewData & { state: 'waiting' | 'refused' })[], coach: string): MemoryRow[] {
  const out: MemoryRow[] = [...rows];
  for (const w of waiting) {
    if (w.state !== 'waiting') continue; const at = out.findIndex(r => r.mine && r.session_id === w.review.session), had = out[at], gone = new Set([...(w.review.removed ?? []), ...w.lines.map(l => l.id), ...w.reflections.map(l => l.id)]), now = had?.review?.saved_at ?? w.shown.endsAt;
    const row: MemoryRow = { waits: w.lines.length + w.reflections.length,
      session_id: w.review.session, batch_id: w.shown.batch, class_name: w.shown.className, starts_at: w.shown.startsAt, ends_at: w.shown.endsAt, cancelled: had?.cancelled ?? false, coach_id: coach, coach_name: had?.coach_name ?? null, mine: true, done: had?.done ?? [],
      review: { id: w.review.id, revision: w.base, mode: w.review.mode, seconds: w.review.seconds ?? null, aim: w.review.aim ?? had?.review?.aim ?? null, pace: w.review.pace ?? had?.review?.pace ?? null, topic: w.review.topic ?? had?.review?.topic ?? null, course: w.review.course ?? had?.review?.course ?? null, course_month: w.review.course_month ?? had?.review?.course_month ?? null, course_week: w.review.course_week ?? had?.review?.course_week ?? null, lesson: w.review.lesson ?? had?.review?.lesson ?? null, saved_at: now },
      notes: [...(had?.notes ?? []).filter(n => !gone.has(n.id)), ...w.lines.map(l => ({ id: l.id, section: l.section, student: l.student ?? null, student_name: (l.student && w.shown.children[l.student]) || null, activity_key: l.activity_key ?? null, activity_name: l.activity_name ?? null, worked: l.worked ?? null, body: l.body, source: l.source, quote: l.quote ?? null, at_seconds: l.at_seconds ?? null, edited: !!l.edited, safety: l.safety ?? null, capture: null, created_at: now, skills: w.skills.filter(s => s.note === l.id).map(({ note: _note, ...s }) => s) }))],
      reflections: [...(had?.reflections ?? []).filter(n => !gone.has(n.id)), ...w.reflections.map(l => ({ id: l.id, body: l.body, theme: l.theme ?? null, source: l.source, quote: l.quote ?? null, at_seconds: l.at_seconds ?? null, capture: null, created_at: now }))],
    };
    if (at < 0) out.push(row); else out[at] = row;
  }
  return out;
}
