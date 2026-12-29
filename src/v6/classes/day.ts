// The day of a class as the class screens say it: "Mon", and "Mon, 4 Jan" when it is not in this week, where a day alone would mean another date.
import { localParts } from '../../classes/model';
import { v6Date } from '../../ui/v6/dates';
import type { useLook } from '../../ui/v6/look';
import { dayText } from '../week/text';
import { addDays, dayOf, type OneClass } from './model';
import { DAYS } from '../week/week';

export const mondayOf = (date: string) => addDays(date, -DAYS.indexOf(dayOf(date)));
export function dayOfClass(lib: ReturnType<typeof useLook>['lib'], c: Pick<OneClass, 'day' | 'date'>, now: Date, timezone: string): string {
  return mondayOf(c.date) === mondayOf(localParts(now.toISOString(), timezone).date) ? dayText(lib, c.day) : v6Date(c.date, { year: false });
}
