// The founder's corrections: every change is one step that can be taken back, down to the engine's first text. Plain functions; nothing here is changed in place.
import { places, sounds, wordsOf } from '../../../supabase/functions/review-words/ears.ts';
import type { Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

/** `first`: its place among the engine's words, null once it was typed. `line`: which line it belongs to. */
export type Piece = { word: Word; first: number | null; line: number };
/** `accept`: engine words the founder heard again and found right. */
export type Step = { at: number; out: Piece[]; in: Piece[] } | { accept: number[] };
export type Sheet = { first: readonly Word[]; now: readonly Piece[]; steps: readonly Step[]; accepted: ReadonlySet<number> };

export const textOf = (pieces: readonly Piece[]): string => pieces.map(p => p.word.text).join(' ');
const split = (text: string) => text.split(/\s+/).filter(Boolean);

/** Where each line begins: behind a stop, behind a pause of a second, and before it gets too long to read (sooner where the engine writes no stops). */
export function lineStarts(words: readonly Word[]): number[] {
  const stop = (w: Word) => /[.?!।॥]["'”’)\]]*$/.test(w.text), most = words.some(stop) ? 30 : 14, out: number[] = [];
  words.forEach((w, i) => { if (!i || stop(words[i - 1]) || w.from - words[i - 1].to >= 0.95 || i - out[out.length - 1] >= most) out.push(i); }); return out;
}
function firstSheet(words: readonly Word[]): Sheet {
  const starts = new Set(lineStarts(words)); let line = -1; return { first: words, now: words.map((word, first) => { if (starts.has(first)) line++; return { word, first, line }; }), steps: [], accepted: new Set() };
}
function take(s: Sheet, step: Step): Sheet {
  if ('accept' in step) return { ...s, steps: [...s.steps, step], accepted: new Set([...s.accepted, ...step.accept]) };
  return { ...s, steps: [...s.steps, step], now: [...s.now.slice(0, step.at), ...step.in, ...s.now.slice(step.at + step.out.length)] };
}
const key = (text: string) => wordsOf(text).map(sounds).join(' ') || text;
/** One word heard a little differently: fewer than half of its sounds are other ones. */
export function alike(a: string, b: string): boolean {
  const x = [...key(a)], y = [...key(b)]; let row = y.map((_, j) => j + 1);
  x.forEach((c, i) => { let left = i + 1, corner = i; row = y.map((d, j) => { const best = Math.min(left + 1, row[j] + 1, corner + (c === d ? 0 : 1)); corner = row[j]; return (left = best); }); });
  return (row[y.length - 1] ?? x.length) * 2 < Math.max(x.length, y.length);
}
/** For each new word the line it certainly belongs to, else null. Certain: every best way to lay the two wordings side by side puts it on a word of that line, or it stands one for one in the place of a word it sounds like. */
function certain(out: readonly Piece[], typed: readonly string[]): (number | null)[] {
  const a = out.map(p => key(p.word.text)), b = typed.map(key), n = a.length, m = b.length, table = () => Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)), head = table(), tail = table();
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) head[i][j] = a[i - 1] === b[j - 1] ? head[i - 1][j - 1] + 1 : Math.max(head[i - 1][j], head[i][j - 1]);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) tail[i][j] = a[i] === b[j] ? tail[i + 1][j + 1] + 1 : Math.max(tail[i + 1][j], tail[i][j + 1]);
  const best = tail[0][0], on = b.map((w, j) => { for (let i = 0; i <= n; i++) if (head[i][j] + tail[i][j + 1] === best) return []; return a.flatMap((v, i) => (v === w && head[i][j] + 1 + tail[i + 1][j + 1] === best ? [i] : [])); });
  const sure = on.map(at => (at.length && at.every(i => out[i].line === out[at[0]].line) ? out[at[0]].line : null));
  for (let j = 0, last = -1; j <= m; j++) {
    if (j < m && sure[j] === null) continue; const i0 = last < 0 ? 0 : Math.max(...on[last]) + 1, i1 = j < m ? Math.min(...on[j]) : n;
    if (i1 - i0 === j - last - 1) for (let k = last + 1; k < j; k++) { const old = out[i0 + k - last - 1]; if (alike(old.word.text, typed[k])) sure[k] = old.line; } last = j;
  } return sure;
}
/** Where `line` ends and `next` begins in a new wording: behind its first `from` to `to` words. Are the two not the same, then nobody can know it from the words, and it has to be asked. */
export type End = { line: number; next: number; from: number; to: number };
/** All line ends that lie inside or at the edge of what `text` would replace. */
export function ends(s: Sheet, at: number, count: number, text: string): End[] {
  const out = s.now.slice(at, at + count), typed = split(text), sure = certain(out, typed), lines = [...new Set([...(at ? [s.now[at - 1]] : []), ...s.now.slice(at, at + count + 1)].map(p => p.line))];
  return lines.slice(1).map((next, i) => { const line = lines[i], first = sure.findIndex(l => l !== null && l >= next), from = sure.reduce((k: number, l, j) => (l !== null && l <= line ? j + 1 : k), 0); return { line, next, from, to: first < 0 ? typed.length : first }; });
}
/** The line of each new word. An unclear one gets a line of its own between the two, which is given to nobody. */
function apart(all: readonly End[], typed: readonly string[], line: number): number[] {
  return typed.map((_, i) => { const open = all.find(e => i >= e.from && i < e.to); return open ? open.line + (open.next - open.line) / 2 : all.reduce((l, e) => (i >= e.to ? e.next : l), all[0]?.line ?? line); });
}
/** Puts `text` where `count` words stand from `at` on; an empty text deletes them. `cuts`: for each of `ends` how many of the new words stand before it. Without them words written inside one line stay in it, and of several lines no unclear word is given to one. */
export function write(s: Sheet, at: number, count: number, text: string, cuts?: readonly number[]): Sheet {
  const out = s.now.slice(at, at + count); if (at < 0 || count < 1 || out.length < count) return s;
  const typed = split(text), all = cuts || out.some(p => p.line !== out[0].line) ? ends(s, at, count, text) : [];
  return put(s, at, out, typed, apart(cuts ? all.map((e, i) => { const k = Math.min(e.to, Math.max(e.from, ...cuts.slice(0, i + 1))); return { ...e, from: k, to: k }; }) : all, typed, out[0].line));
}
function put(s: Sheet, at: number, out: Piece[], typed: readonly string[], lines: readonly number[]): Sheet {
  if (typed.join(' ') === textOf(out)) return s; const count = out.length, from = out[0].word.from, to = out[count - 1].word.to, each = (to - from) / Math.max(1, typed.length);
  // A word left as it was is settled with the rest: it keeps its time and score, but no doubt stands on it any more.
  const word = (t: string, i: number): Word => (typed.length === count ? (t === out[i].word.text ? out[i].word : { ...out[i].word, text: t, score: null }) : { text: t, from: from + i * each, to: from + (i + 1) * each, timed: 'estimated', score: null });
  return take(s, { at, out, in: typed.map((t, i) => ({ word: word(t, i), first: null, line: lines[i] })) });
}
/** Adds words behind place `after`; -1: at the very beginning. `line`: the line they belong to; else that of the word before them. */
export function add(s: Sheet, after: number, text: string, line?: number): Sheet {
  const typed = split(text); if (!typed.length || after < -1 || after >= s.now.length) return s;
  const before = s.now[after], next = s.now[0], at = before?.word.to ?? next?.word.from ?? 0;
  return take(s, { at: after + 1, out: [], in: typed.map(t => ({ word: { text: t, from: at, to: at, timed: 'estimated', score: null }, first: null, line: line ?? before?.line ?? next?.line ?? 0 })) });
}
export function accept(s: Sheet, first: readonly number[]): Sheet { const fresh = first.filter(i => !s.accepted.has(i)); return fresh.length ? take(s, { accept: fresh }) : s; }
export function undo(s: Sheet): Sheet {
  const step = s.steps[s.steps.length - 1]; if (!step) return s; const steps = s.steps.slice(0, -1);
  if ('accept' in step) return { ...s, steps, accepted: new Set([...s.accepted].filter(i => !step.accept.includes(i))) };
  return { ...s, steps, now: [...s.now.slice(0, step.at), ...step.out, ...s.now.slice(step.at + step.in.length)] };
}
/** Held against the engine's text, not counted by taps. Between two words that stayed, the longer side counts. */
export function changedWords(s: Sheet): number {
  const a = s.first.map(w => w.text), b = s.now.map(p => p.word.text), at = places(a, b); let sum = 0, i0 = 0, j0 = 0;
  const gap = (i: number, j: number) => { sum += Math.max(i - i0, j - j0); i0 = i + 1; j0 = j + 1; }; at.forEach((j, i) => { if (j >= 0) gap(i, j); }); gap(a.length, b.length); return sum;
}
const isPiece = (p: unknown): p is Piece => { const x = p as Piece | null; return typeof x?.word?.text === 'string' && typeof x.word.from === 'number' && typeof x.word.to === 'number' && typeof x.line === 'number'; };
/** The sheet as it was left. Steps that do not fit are not used; a corrected text always counts more than its steps, so that no correction is lost. */
export function open(words: readonly Word[], steps: unknown = [], corrected: string | null = null): Sheet {
  let s = firstSheet(words);
  for (const step of Array.isArray(steps) ? steps as Step[] : []) {
    if (step && 'accept' in step && Array.isArray(step.accept)) { s = take(s, { accept: step.accept.filter(i => Number.isInteger(i) && i >= 0 && i < words.length) }); continue; }
    if (!step || !('at' in step) || !Array.isArray(step.out) || !Array.isArray(step.in) || !step.in.every(isPiece) || !step.out.every(isPiece) || step.at > s.now.length || textOf(s.now.slice(step.at, step.at + step.out.length)) !== textOf(step.out)) break;
    s = take(s, step);
  }
  if (corrected === null || corrected === textOf(s.now)) return s;
  const want = split(corrected), have = s.now.map(p => p.word.text); let head = 0, tail = 0;
  while (head < want.length && head < have.length && want[head] === have[head]) head++; while (tail < want.length - head && tail < have.length - head && want[want.length - 1 - tail] === have[have.length - 1 - tail]) tail++;
  const text = want.slice(head, want.length - tail).join(' '), count = have.length - tail - head, a = s.now[head - 1]?.line, b = s.now[head]?.line;
  // Nobody can be asked here: what is not clear stands in a line of its own.
  return count ? put(s, head, s.now.slice(head, head + count), split(text), apart(ends(s, head, count, text), split(text), b)) : add(s, head - 1, text, a !== undefined && b !== undefined ? (a + b) / 2 : undefined);
}
