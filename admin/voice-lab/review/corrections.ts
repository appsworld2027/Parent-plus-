// The founder's corrections: every change is one step that can be taken back, down to the engine's first text. Plain functions; nothing here is changed in place.
import { places } from '../../../supabase/functions/review-words/ears.ts';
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
/** Puts `text` where `count` words stand from `at` on; an empty text deletes them. */
export function write(s: Sheet, at: number, count: number, text: string): Sheet {
  const out = s.now.slice(at, at + count); if (at < 0 || count < 1 || out.length < count) return s;
  const typed = split(text); if (typed.join(' ') === textOf(out)) return s;
  const from = out[0].word.from, to = out[count - 1].word.to, each = (to - from) / Math.max(1, typed.length);
  const word = (t: string, i: number): Word => (typed.length === count ? { ...out[i].word, text: t, score: null } : { text: t, from: from + i * each, to: from + (i + 1) * each, timed: 'estimated', score: null });
  return take(s, { at, out, in: typed.map((t, i) => (typed.length === count && t === out[i].word.text ? out[i] : { word: word(t, i), first: null, line: out[Math.min(i, count - 1)].line })) });
}
/** Adds words behind place `after`; -1: at the very beginning. */
export function add(s: Sheet, after: number, text: string): Sheet {
  const typed = split(text); if (!typed.length || after < -1 || after >= s.now.length) return s;
  const before = s.now[after], next = s.now[0], at = before?.word.to ?? next?.word.from ?? 0;
  return take(s, { at: after + 1, out: [], in: typed.map(t => ({ word: { text: t, from: at, to: at, timed: 'estimated', score: null }, first: null, line: before?.line ?? next?.line ?? 0 })) });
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
  const text = want.slice(head, want.length - tail).join(' '), count = have.length - tail - head; return count ? write(s, head, count, text) : add(s, head - 1, text);
}
