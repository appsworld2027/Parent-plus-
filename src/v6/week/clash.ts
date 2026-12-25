// V6.4: when a class is, beside the other classes of the week. The words of the time row, the yellow clash message (V6-R-63), "Same time as ..." (V6-R-59) and exact repeats.
// A class lasts until its own end when the coach said one, else an hour (GAP-06). Times are "HH:MM", as in Sitting.
import { CLASS_MINUTES, DAYS, nameKey, sameClass, timeLabel, type Day, type Sitting } from './week';

type Hours = { start: string; end?: string };
const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const hhmm = (at: number) => `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
const span = (x: Hours) => { const from = minutes(x.start), to = x.end ? minutes(x.end) : from + CLASS_MINUTES; return { from, to: to > from ? to : to + 1440 }; };
const together = (a: Hours, b: Hours) => { const x = span(a), y = span(b); return x.from < y.to && y.from < x.to; };

/** An hour is what the app gives a class whose end was not said (up to midnight). */
export const isHourLong = (x: { start: string; end: string }) => minutes(x.end) - minutes(x.start) === CLASS_MINUTES || (x.end === '23:59' && minutes(x.start) > 23 * 60 - 1);
/** "4:00 PM": as the time box shows it, always with its minutes. */
export const clockText = (t: string) => { const [h, m] = t.split(':'); return `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? 'AM' : 'PM'}`; };
/** "4 – 5 PM", "11 AM – 12 PM". */
export function timeRange(start: string, end: string): string { const a = timeLabel(start), b = timeLabel(end); return `${a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a} – ${b}`; }
/** What the time box holds after one tap in the time row. An empty box starts at 4:00 PM; a part that was not touched stays as the coach said it. */
export function pickTime(now: string, part: 'open' | 'hour' | 'minutes' | 'half', value: string): string {
  const [h, m] = (now || '16:00').split(':').map(Number), pm = h >= 12;
  if (part === 'hour') return hhmm((Number(value) % 12 + (pm ? 12 : 0)) * 60 + m);
  if (part === 'minutes') return hhmm(h * 60 + Number(value));
  if (part === 'half') return hhmm((h % 12 + (value === 'PM' ? 12 : 0)) * 60 + m);
  return hhmm(h * 60 + m);
}

export type Clash = {
  /** Every day picked has this class at this time already. */ repeat: boolean;
  classes: { name: string; days: Day[]; start: string; end: string }[];
  /** The picked days that are taken, each with all its classes in the order of the day. */ days: { day: Day; classes: { name: string; start: string; end: string; hit: boolean }[] }[];
  /** The next start that is free on every picked day, or null after eight in the evening. */ free: string | null;
};
const LAST_START = 20 * 60, STEP = 30;
export function freeOf(week: readonly Sitting[], days: readonly Day[], start: string): string | null {
  for (let at = minutes(start) + STEP; at <= LAST_START; at += STEP) if (!week.some(s => days.includes(s.day) && together(s, { start: hhmm(at) }))) return hhmm(at);
  return null;
}
const taken = (week: readonly Sitting[]) => { const have = new Set(week.map(s => `${s.day}|${sameClass(s)}`)); return (s: { day: Day; name: string; start: string }) => have.has(`${s.day}|${sameClass(s)}`); };
export function clashOf(week: readonly Sitting[], form: { days: readonly Day[]; start: string; name: string }): Clash | null {
  if (!form.days.length || !form.start) return null;
  const hits = week.filter(s => form.days.includes(s.day) && together(s, form)); if (!hits.length) return null;
  const classes = new Map<string, Clash['classes'][number]>();
  for (const s of hits) { const key = `${sameClass(s)}|${s.end}`, one = classes.get(key) ?? { name: s.name, days: [], start: s.start, end: s.end }; classes.set(key, { ...one, days: DAYS.filter(d => d === s.day || one.days.includes(d)) }); }
  const has = taken(week);
  return { repeat: form.days.every(day => has({ day, name: form.name, start: form.start })), classes: [...classes.values()], free: freeOf(week, form.days, form.start),
    days: DAYS.filter(d => hits.some(s => s.day === d)).map(day => ({ day, classes: week.filter(s => s.day === day).sort((a, b) => a.start.localeCompare(b.start)).map(s => ({ name: s.name, start: s.start, end: s.end, hit: hits.includes(s) })) })) };
}
/** What is new in `more`: an exact repeat (day, name and start) of the week, or of another in the list, is left out (V6-R-59). */
export function withoutRepeats(week: readonly Sitting[], more: readonly Sitting[]): Sitting[] {
  const out: Sitting[] = []; for (const s of more) if (!taken([...week, ...out])(s)) out.push(s); return out;
}
/** The other classes at the same time as this one, each with the days they share. */
export function sameTimeAs<R extends { name: string; start: string; end?: string; days: readonly Day[] }>(row: R, rows: readonly R[]): { name: string; days: Day[] }[] {
  return rows.filter(x => x !== row && !(nameKey(x.name) === nameKey(row.name) && x.start === row.start) && together(x, row)).map(x => ({ name: x.name, days: DAYS.filter(d => row.days.includes(d) && x.days.includes(d)) })).filter(x => x.days.length);
}
