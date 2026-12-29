import type { Marks } from '../../classes/model';
import type { TodayRows } from './model';

/** The facts of Home once the server has these marks of a class: right at the next opening, before Home has read again. */
export const marked = (rows: TodayRows, session: string, marks: Marks): TodayRows => {
  const now = { ...rows.saved?.[session], ...marks }, all = Object.values(now);
  return { ...rows, saved: { ...rows.saved, [session]: now }, marks: { ...rows.marks, [session]: all.length }, present: { ...rows.present, [session]: all.filter(m => m === 'present' || m === 'late').length } };
};
