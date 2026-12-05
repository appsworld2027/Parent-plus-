// S-17 attendance rules (pure). Nobody is pre-marked; unmarked children are named; a roster change needs review; a saved class is corrected, never saved again.
import { eligibleStudents, type ClassContext, type ClassSession, type Marks, MARKS } from './model';
const SHOWN = 10;
export function unmarkedNames(marks: Marks, context: ClassContext, session: ClassSession, tz: string): string[] {
  return eligibleStudents(context, session, tz).filter(s => !(MARKS as readonly string[]).includes(marks[s.id])).map(s => s.name);
}
export function unmarkedProblem(marks: Marks, context: ClassContext, session: ClassSession, tz: string): string | null {
  const names = unmarkedNames(marks, context, session, tz); if (!names.length) return null;
  const more = names.length - SHOWN;
  return `Mark these children before saving: ${names.slice(0, SHOWN).join(', ')}${more > 0 ? ` and ${more} more` : ''}.`;
}
export function rosterReview(opened: string[], now: string[]) {
  const was = new Set(opened), is = new Set(now);
  const added = now.filter(id => !was.has(id)), removed = opened.filter(id => !is.has(id));
  return { added, removed, needsReview: added.length > 0 || removed.length > 0 };
}
export const saveRoute = (session: Pick<ClassSession, 'status' | 'attendance_revision'>): 'first-save' | 'correction' | 'blocked' =>
  session.status === 'cancelled' ? 'blocked' : session.attendance_revision > 0 ? 'correction' : 'first-save';
// A second tap while the first save is running does nothing (returns null); the run is allowed again once it finishes.
export function createSaveOnce<T>(run: () => Promise<T>): () => Promise<T | null> {
  let busy = false;
  return async () => { if (busy) return null; busy = true; try { return await run(); } finally { busy = false; } };
}
