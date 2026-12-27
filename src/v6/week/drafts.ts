// V6.4, "You check": the classes found in the coach's words, before they are a week. Pure. What is missing stays empty, what was worked out is marked (V6-R-58).
import { classRows, CLASS_MINUTES, DAYS, DEFAULT_NAME, NAME_MAX, nameKey, notRead, parseWeek, type Day, type Sitting } from './week';

export type Mark = 'name' | 'days' | 'time';
export type Draft = { name: string; days: Day[]; start: string | null; /** Null: no end was said. */ end: string | null; place: string | null; /** "We guessed the ..." */ chk: Partial<Record<Mark, true>> };

const HOUR = /^(?:[01]\d|2[0-3]):[0-5]\d$/, LAST = 24 * 60 - 1;
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), clock = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const anHourOn = (start: string) => clock(Math.min(minutes(start) + CLASS_MINUTES, LAST));
const isHour = (t: unknown): t is string => typeof t === 'string' && HOUR.test(t);

/** Words about an hour ("around 4", "for 2 hours"); any other words that were not understood are about the day ("alternate", "from January"). */
const ABOUT_HOUR = /\d\s*:|\b(?:around|about|approx\w*|roughly|nearly|almost|after|before|half|quarter|sa+(?:dh|rh)e|saa+de|paune|dedh|dhai|mid(?:day|night)|tonight|till|until|onwards?|baje|o\s?['’]?\s?clock|minutes?|mins|hours?|hrs?)\b|साढ़े|डेढ़|ढाई|पौने|बजे/iu;
/** The fixed rules (week.ts) as classes to check: what they could not read is a class with something missing, not a line under the list. */
export function readByRules(words: string): Draft[] {
  const byEnd = new Map<string, Sitting[]>(); for (const s of parseWeek(words)) byEnd.set(s.end, [...(byEnd.get(s.end) ?? []), s]);
  const named = (name: string): Pick<Draft, 'name' | 'chk'> => (name && name !== DEFAULT_NAME ? { name, chk: {} } : { name: DEFAULT_NAME, chk: { name: true } });
  const out: Draft[] = [...byEnd.values()].flatMap(classRows).map(r => ({ ...named(r.name), days: r.days, start: r.start, end: r.end === anHourOn(r.start) ? null : r.end, place: r.place ?? null }));
  for (const m of notRead(words)) {
    // The class was made at its hour, and some of its words were not understood: a mark on it.
    if (m.of) { for (const d of out) if (d.start === m.of && nameKey(d.name) === nameKey(m.name)) d.chk[ABOUT_HOUR.test(m.unclear ?? '') ? 'time' : 'days'] = true; continue; }
    out.push({ ...named(m.name), days: m.days, start: m.time ?? null, end: null, place: null });
  }
  return out;
}

/** What week-read answered. The server checked the answer already; one that has not its form at all is not used in part. */
export function draftsOf(answer: unknown): Draft[] | null {
  const list = (answer as { classes?: unknown } | null)?.classes; if (!Array.isArray(list)) return null;
  const out: Draft[] = [], word = (v: unknown) => v === null || typeof v === 'string', hour = (v: unknown) => v === null || isHour(v);
  for (const c of list as { name: string | null; days: Day[]; start: string | null; end: string | null; place: string | null; worked_out: Mark[] }[]) {
    if (!c || !word(c.name) || !word(c.place) || !hour(c.start) || !hour(c.end) || !Array.isArray(c.days) || !c.days.every(d => DAYS.includes(d)) || !Array.isArray(c.worked_out)) return null;
    const marks = (['name', 'days', 'time'] as const).filter(m => c.worked_out.includes(m) || (m === 'name' && !c.name));
    out.push({ name: c.name || DEFAULT_NAME, days: DAYS.filter(d => c.days.includes(d)), start: c.start, end: c.end, place: c.place, chk: Object.fromEntries(marks.map(m => [m, true])) });
  }
  return out;
}

/** What the coach still has to give, in the order of the card. */
export function missing(d: Draft): Mark[] {
  const name = d.name.trim(); return [...(name && name.length <= NAME_MAX ? [] : ['name' as const]), ...(d.days.length ? [] : ['days' as const]), ...(isHour(d.start) && minutes(d.start) < LAST ? [] : ['time' as const])];
}
/** The week to save, each class once; null while anything is missing. */
export function draftsToSittings(drafts: readonly Draft[]): Sitting[] | null {
  if (drafts.some(d => missing(d).length)) return null;
  const week = new Map<string, Sitting>();
  for (const d of drafts) for (const day of DAYS) if (d.days.includes(day)) {
    const name = d.name.trim(), start = d.start!, key = `${day}|${start}|${nameKey(name)}`; if (week.has(key)) continue;
    week.set(key, { day, start, end: isHour(d.end) && d.end > start ? d.end : anHourOn(start), name, ...(d.place ? { place: d.place } : {}) });
  }
  return [...week.values()];
}
