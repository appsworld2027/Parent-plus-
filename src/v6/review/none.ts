// Why the class review has no class to open, as the coach is told it. A class that has not begun has nothing to review (V6.6-CHG-51).
import type { AppTextKey } from '../../library';

export type None = { title: AppTextKey; line?: AppTextKey; /** Words for a parent can be written meanwhile, as in V6.5. */ write: boolean };
/** `asked`: the review was opened for one class, which is not there any more. `can`: what this person may do. */
export function whyNone(batches: readonly { archived_at?: string | null }[], asked: boolean, can: { manages: boolean; teaches: boolean }): None {
  if (asked) return { title: 'class.not-here', line: 'class.not-here-message', write: false };
  if (!batches.some(b => !b.archived_at)) return { title: can.manages ? 'rev.no-class' : can.teaches ? 'a_assigned.none-yet' : 'a_assigned.owner-adds', write: false };
  return { title: 'rev.none-begun', line: 'rev.once-started', write: can.teaches };
}
