import { localParts } from '../../classes/model';
// One way to write a date on every V6 screen: "Mon, 21 Dec 2026", as in the prototype's top bar. Pure: no phone's own language data decides the words or the commas.
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `value`: a moment (a Date or a database time), shown on its day in `timeZone`, the academy's; or a day without a time ("2026-12-21"), which is the same day everywhere.
 *  `year` and `weekday` can be left out where V6 has no room or does not show them. Nothing, or something that is not a date, gives ''. */
export function v6Date(value: Date | string | null | undefined, { timeZone, year = true, weekday = true }: { timeZone?: string; year?: boolean; weekday?: boolean } = {}): string {
  if (!value) return '';
  const plain = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null, moment = plain ? null : new Date(value);
  if (moment && Number.isNaN(moment.getTime())) return '';
  const [y, m, d] = plain ? plain.slice(1).map(Number) : dayIn(moment!, timeZone), at = new Date(Date.UTC(y, m - 1, d));
  if (at.getUTCMonth() !== m - 1 || at.getUTCDate() !== d) return ''; // 30 February
  return `${weekday ? `${DAYS[at.getUTCDay()]}, ` : ''}${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ''}`;
}
/** A day with its clock, both the academy's: "Mon, 21 Dec, 16:00". A time that cannot be read is given back as it came. */
export function v6Moment(iso: string, timeZone: string): string {
  const day = v6Date(iso, { timeZone, year: false });
  try { return day && `${day}, ${localParts(iso, timeZone).time}` || iso; } catch { return day || iso; }
}
/** A line that names days as the database writes them ("From 2026-12-01"), with each written as V6 writes a day. */
export const v6Days = (line: string): string => line.replace(/\b\d{4}-\d{2}-\d{2}\b/g, day => v6Date(day) || day);
/** Year, month and day of a moment in a time zone; an unknown zone falls back to UTC, the same on every phone. */
function dayIn(moment: Date, timeZone?: string): number[] {
  const read = (zone?: string) => { const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(moment); return ['year', 'month', 'day'].map(k => Number(parts.find(p => p.type === k)!.value)); };
  try { return read(timeZone); } catch { return read('UTC'); }
}
