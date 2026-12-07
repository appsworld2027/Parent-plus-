import { stageNames, type TeachingPath } from '../teachingpath/path';
// Monthly progress report for one child (M2-23, MR-01..08), built from facts the coach already recorded. Sent to the family inside Parent Plus only (child content never goes by WhatsApp).
export type ReportMark = { status: string; starts_at: string };
export type ReportNote = { recorded_at: string; note: string };
export const monthKey = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit' }).format(new Date(iso)).slice(0, 7);
export const previousMonth = (month: string) => { const [y, m] = month.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
export const monthLabel = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
// Cut by whole characters (never leaves half an emoji, which would break the text or a share link) and drop stray surrogates.
export const cutChars = (v: string, n: number) => [...v.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')].slice(0, n).join('');
// Words that sound like a deadline, rank, comparison, score or diagnosis. Such a line never goes into a family message.
const FLAG = /\b(deadline|due (by|on|date)|by (the )?(mon|tues|wednes|thurs|fri|satur|sun)day|by (next|end of)|must (finish|learn|master|be)|have to|ahead of|behind|better than|worse than|best|worst|rank(ed|ing)?|top of|scores?d?|grade[sd]?|slow(er)?|faster|diagnos\w*|disorder|delay(ed)?|level \d|adh?d|autis\w*|dyslexi\w*|dyspraxi\w*|dyscalculi\w*|asperger\w*|special needs|weak(er|est)?|strong(er|est)|top (student|child|kid)|compar\w*|\w+er than|than (the )?others|tested on|test on|exam|pass by|lags?|lagging|guarantee[ds]?|promise[ds]?|will (master|be able|become|pass|win)|by (the )?age|(fluent|ready|perfect|proficient) (in|by) (just )?\d+ (weeks?|months?|years?))\b/i;
export const flagged = (v: string) => FLAG.test(v);
// DEF-B5: another child's name must never reach a family message. Matches whole words, any case, on the full name and on each name part of 3+ letters, except parts the child itself has.
// Text is NFC-normalised and split on anything that is not a letter, combining mark or digit (so Devanagari vowel signs stay inside the word and a curly or straight apostrophe both split). A one-word name of 2+ letters (Om, Jo, Ai) must match exactly; parts of longer names match from 3 letters. Known limit: a surname shared with the child is never matched, so "Tara Shah" noted for "Ria Shah" is caught by "Tara" only.
const words = (v: string) => v.normalize('NFC').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
export function mentionsOtherChild(text: string, others: string[], self: string): boolean {
  const mine = new Set(words(self)); const found = new Set(words(text));
  return others.some(o => { const parts = words(o); return parts.some(w => (parts.length === 1 ? w.length >= 2 : w.length >= 3) && !mine.has(w) && found.has(w)); });
}
export const stagesForChild = (paths: TeachingPath[]): string[] => [...new Set(paths.flatMap(stageNames))];
export type Report = { namedNotes: number; nextBlocked: string | null; noteWarning: boolean; held: number; attended: number; late: number; absent: number; excused: number; notes: string[]; text: string; empty: boolean; thin: boolean };
const dayLabel = (iso: string, tz: string) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: 'numeric', month: 'short' }).format(new Date(iso));
export function monthlyReport(academy: string, student: string, month: string, tz: string, marks: ReportMark[], notes: ReportNote[], next?: string, others: string[] = []): Report {
  const m = marks.filter(x => monthKey(x.starts_at, tz) === month && ['present', 'late', 'absent'].includes(x.status));
  const excused = marks.filter(x => monthKey(x.starts_at, tz) === month && x.status === 'excused').length;
  const held = m.length, late = m.filter(x => x.status === 'late').length, absent = m.filter(x => x.status === 'absent').length, attended = m.filter(x => x.status === 'present' || x.status === 'late').length;
  const inMonth = notes.filter(n => n.note.trim() && monthKey(n.recorded_at, tz) === month);
  const namedNotes = inMonth.filter(n => mentionsOtherChild(n.note, others, student)).length;
  const chosen = inMonth.filter(n => !mentionsOtherChild(n.note, others, student)).sort((a, b) => Date.parse(b.recorded_at) - Date.parse(a.recorded_at)).slice(0, 3);
  const picked = chosen.map(n => cutChars(n.note.trim(), 300));
  const empty = !held && !excused && !picked.length;
  const lines = [`${academy} — ${monthLabel(month)} progress for ${student}`];
  if (held) lines.push(`Classes: attended ${attended} of ${held}${late ? ` (${late} late)` : ''}${absent ? `, missed ${absent}` : ''}${excused ? `, ${excused} excused` : ''}.`);
  else if (excused) lines.push(`Classes: ${excused} excused.`);
  if (picked.length) lines.push('', 'From the coach:', ...chosen.map((n, i) => `• ${dayLabel(n.recorded_at, tz)}: ${picked[i]}`));
  const thin = !empty && held + picked.length < 2;
  if (empty) lines.push('Nothing was recorded this month.');
  else if (thin) lines.push('', 'Not much was recorded this month, so this is a short update.');
  let upNext = cutChars((next ?? '').trim(), 120);
  const nextBlocked = upNext && mentionsOtherChild(upNext, others, student) ? 'Next in class names another child, so it was left out. Write it without any child\'s name.'
    : upNext && flagged(upNext) ? 'Next in class sounds like a deadline, rank or comparison, so it was left out. Rewrite it as what the class will practise.' : null; if (nextBlocked) upNext = '';
  if (!empty && upNext) lines.push('', `Next in class: ${upNext}`);
  lines.push('', '— Your coach');
  return { namedNotes, nextBlocked,noteWarning: picked.some(flagged), held, attended, late, absent, excused, notes: picked, text: lines.join('\n'), empty, thin };
}
