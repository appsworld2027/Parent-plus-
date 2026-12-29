// Rows of the memory (class_memory) for the specs, as the database gives them. Fictional.
import type { ClassMemoryRow, NoteLineOut } from '../../src/contracts/classReview';

let n = 0;
export const line = (over: Partial<NoteLineOut> & Pick<NoteLineOut, 'section' | 'body'>): NoteLineOut => ({ id: `10000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, student: null, student_name: null, activity_key: null, activity_name: null, worked: null, source: 'said', quote: null, at_seconds: null, edited: false, safety: null, capture: null, created_at: `2026-12-01T00:00:${String(n % 60).padStart(2, '0')}Z`, skills: [], ...over });
export const klass = (session: { id: string; batch_id: string; starts_at: string; ends_at: string }, over: Partial<ClassMemoryRow> & { aim?: 'yes' | 'part' | 'no' | null; reviewed?: boolean } = {}): ClassMemoryRow => {
  const { aim = 'yes', reviewed = true, ...rest } = over;
  return { session_id: session.id, batch_id: session.batch_id, class_name: 'Beginners', starts_at: session.starts_at, ends_at: session.ends_at, cancelled: false, coach_id: 'user-test', coach_name: 'Ananya', mine: true, notes: [], reflections: [], done: [], ...rest,
    review: reviewed ? { id: `review-${session.id}`, revision: 1, mode: 'voice', seconds: 40, aim, pace: null, topic: null, course: 'drawing', course_month: 1, course_week: 1, lesson: null, saved_at: session.ends_at, ...rest.review } : null };
};
