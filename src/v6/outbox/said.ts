import type { Words } from '../../library';
import type { Item } from './outbox';
import type { StudentsData } from './students';

/** What the coach reads when something kept earlier has been sent. null: nothing. A tick stands ticked where it was tapped, and a recording stands in Recordings. */
export function sentWords(i: Item, t: Words): string | null {
  if (i.kind === 'attendance') return t('attendance.saved'); if (i.kind === 'plan') return t('prep.plan-saved'); if (i.kind === 'review') return t('review.saved-later');
  if (i.kind !== 'students') return null; const count = (i.data as StudentsData).kids.length; return count === 1 ? t('addstudents.one-student-added') : t('addstudents.count-students-added', { count });
}
