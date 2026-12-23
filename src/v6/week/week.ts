// V6 W2: the coach's week as plain data. Pure: what was said, typed, photographed or picked becomes sittings; sittings become classes.
// V6-R-12: coaches see classes, not sessions. Nothing is guessed: without a day and a clear time there is no class.
import { createLibrary } from '../../library';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Day = (typeof DAYS)[number];
/** One sitting a week. start and end are 24-hour HH:MM. */
export type Sitting = { day: Day; start: string; end: string; name: string };
export type ClassRow = { key: string; name: string; start: string; end: string; days: Day[] };

export const CLASS_MINUTES = 60, NAME_MAX = 100;
/** What V6 calls a class that was given no name. */
export const DEFAULT_NAME = createLibrary({ subject: 'drawing', subjectName: '' }).text('b_schedule.my-class');
const DAY_WORD = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|weds|wed|thurs|thur|thu|fri|sat|sun)s?';
const DAY_RANGE = new RegExp(`\\b(${DAY_WORD})\\b\\s*(?:-|to)\\s*\\b(${DAY_WORD})\\b`, 'gi');
const ONE_DAY = new RegExp(`\\b${DAY_WORD}\\b`, 'gi');
const dayOf = (word: string): Day => DAYS.find(d => word.toLowerCase().startsWith(d.toLowerCase()))!;
const T = '(\\d{1,2})(?:[:.]([0-5]\\d))?';
const RANGE = new RegExp(`(?<![\\d:.])${T}\\s*(am|pm)?\\s*(?:-|to)\\s*${T}\\s*(am|pm)\\b`, 'i');
const SINGLE = new RegExp(`(?<![\\d:.])${T}\\s*(am|pm)\\b`, 'i');
// Without am or pm only an unmistakably 24-hour time counts: 13:00 to 23:59, or written with a leading zero.
const CLOCK = /(?<![\d:.])(1[3-9]|2[0-3]|0\d):([0-5]\d)(?![\d:]|\s*(?:am|pm))/i;
const CLOCK_RANGE = /(?<![\d:.])(1[3-9]|2[0-3]|0\d):([0-5]\d)\s*(?:-|to)\s*(1[3-9]|2[0-3]|0\d):([0-5]\d)(?!\d)/i;
const FILLER = new Set(['at', 'on', 'every', 'from', 'and', 'i', 'we', 'teach', 'also', 'then', 'class', 'classes', 'the', 'is', 'are', 'have', 'my', 'our', 'a', 'for']);

const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
const minutes = (h: string, m: string | undefined, half: string): number | null => {
  const hour = Number(h); if (hour < 1 || hour > 12) return null;
  return ((hour % 12) + (half.toLowerCase() === 'pm' ? 12 : 0)) * 60 + Number(m ?? 0);
};

type Time = { from: number; to: number; match: string };
function readTime(text: string): Time | null {
  const range = RANGE.exec(text);
  if (range) {
    const [match, h1, m1, half1, h2, m2, half2] = range;
    const to = minutes(h2, m2, half2); let from = minutes(h1, m1, half1 || half2);
    if (from !== null && to !== null && from >= to && !half1) from = minutes(h1, m1, half2.toLowerCase() === 'pm' ? 'am' : 'pm');
    return from === null || to === null ? null : { from, to, match };
  }
  const clocks = CLOCK_RANGE.exec(text);
  if (clocks) return { from: Number(clocks[1]) * 60 + Number(clocks[2]), to: Number(clocks[3]) * 60 + Number(clocks[4]), match: clocks[0] };
  const single = SINGLE.exec(text);
  if (single) { const from = minutes(single[1], single[2], single[3]); return from === null ? null : { from, to: from + CLASS_MINUTES, match: single[0] }; }
  const clock = CLOCK.exec(text);
  if (clock) { const from = Number(clock[1]) * 60 + Number(clock[2]); return { from, to: from + CLASS_MINUTES, match: clock[0] }; }
  return null;
}
const usable = (t: Time | null): t is Time => !!t && t.to > t.from && t.to < 24 * 60;

function readDays(text: string): { days: Day[]; rest: string } {
  const found = new Set<Day>();
  const rest = text.replace(DAY_RANGE, (_m, a: string, b: string) => {
    for (let i = DAYS.indexOf(dayOf(a)); ; i = (i + 1) % 7) { found.add(DAYS[i]); if (DAYS[i] === dayOf(b)) break; }
    return ' ';
  }).replace(ONE_DAY, m => { found.add(dayOf(m)); return ' '; });
  return { days: DAYS.filter(d => found.has(d)), rest };
}
function className(rest: string): string {
  const words = rest.split(/\s+/).map(w => w.replace(/^[^\p{L}\p{N}(]+|[^\p{L}\p{N})+]+$/gu, '')).filter(Boolean);
  while (words.length && FILLER.has(words[0].toLowerCase())) words.shift();
  while (words.length && FILLER.has(words[words.length - 1].toLowerCase())) words.pop();
  const name = words.join(' ').slice(0, NAME_MAX).trim();
  return name ? name[0].toUpperCase() + name.slice(1) : DEFAULT_NAME;
}
// One line or sentence may hold several classes, split by commas. A piece without a time belongs to its neighbour:
// days waiting for their time ("Mon, Wed 4pm") or a name after it ("Tue 5pm, Sketching").
function pieces(segment: string): string[] {
  const out: string[] = []; let waiting = '';
  for (const part of segment.split(',')) {
    const joined = waiting ? `${waiting} ${part}` : part;
    if (readTime(joined)) { out.push(joined); waiting = ''; }
    else if (out.length && !readDays(part).days.length) out[out.length - 1] += ` ${part}`;
    else waiting = joined;
  }
  return out;
}
function unique(all: Sitting[]): Sitting[] {
  return [...new Map(all.map(s => [`${s.day}|${s.start}|${s.name.toLowerCase()}`, s])).values()];
}
export function parseWeek(text: string): Sitting[] {
  // "4 p.m. Advanced" ends a sentence as well as an abbreviation: keep that full stop.
  const clean = text.replace(/[\u2012-\u2015]/g, '-').replace(/\b([ap])\s?\.\s?m\.(?=\s+\p{Lu})/giu, '$1m. ').replace(/\b([ap])\s?\.\s?m\b\.?/gi, '$1m');
  const out: Sitting[] = [];
  for (const segment of clean.split(/[;\n|]+|\.(?=\s|$)/)) {
    let said: Day[] = []; // "Sun 4 pm Clay, 5 pm Collage": a time with no day of its own belongs to the days just said
    for (const piece of pieces(segment)) {
      const time = readTime(piece); if (!usable(time)) continue;
      const { days, rest } = readDays(piece.replace(time.match, ' '));
      if (days.length) said = days;
      for (const day of said) out.push({ day, start: hhmm(time.from), end: hhmm(time.to), name: className(rest) });
    }
  }
  return unique(out);
}
/** The Manual tab: the days are picked, the time and name are typed. The name is kept as the coach typed it. */
export function manualSessions(days: readonly Day[], time: string, name: string): Sitting[] {
  const t = readTime(time.replace(/\b([ap])\s?\.\s?m\b\.?/gi, '$1m').trim()); if (!usable(t)) return [];
  const typed = name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) || DEFAULT_NAME;
  return DAYS.filter(d => days.includes(d)).map(day => ({ day, start: hhmm(t.from), end: hhmm(t.to), name: typed }));
}
export const nameKey = (name: string) => name.normalize('NFKC').trim().toLowerCase();
export const rowKey = (s: { name: string; start: string }) => `${nameKey(s.name)}|${s.start}`;
/** One row per class name and time, in the order first given. */
export function classRows(all: readonly Sitting[]): ClassRow[] {
  const rows = new Map<string, ClassRow>();
  for (const s of all) {
    const row = rows.get(rowKey(s)) ?? rows.set(rowKey(s), { key: rowKey(s), name: s.name, start: s.start, end: s.end, days: [] }).get(rowKey(s))!;
    if (!row.days.includes(s.day)) row.days.push(s.day);
  }
  return [...rows.values()].map(r => ({ ...r, days: DAYS.filter(d => r.days.includes(d)) }));
}
export const weekCounts = (all: readonly Sitting[]) => ({ classes: new Set(all.map(s => nameKey(s.name))).size, sessions: all.length });
export function timeLabel(hhmmText: string): string {
  const [h, m] = hhmmText.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}
