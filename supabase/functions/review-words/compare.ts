// What two listeners heard, compared word for word. Text only: no service, no address, no sound, so a phone app may carry this file (docs/product/class-listener/CONTRACT.md, decision 14).
import type { WordsPart } from '../_shared/review/contract.ts';
import { soundsLike } from '../_shared/review/names.ts';
import { safetyOf } from '../_shared/review/safe.ts';
import { SMALL_WORDS } from '../_shared/review/words.ts';
import { NOT, turned } from './turned.ts';

/** Fewer words in common than this, and the two did not hear the same: then no word is sure. Measured 29 Dec 2026: noise 0 to 25 of 100, badly heard speech from 37, clear speech from 88. */
const SPOKEN = 1 / 3;
const WORD = /[\p{L}\p{M}\p{N}]+/gu;
export const wordsOf = (t: string) => t.normalize('NFC').match(WORD) ?? [], sounds = (w: string) => soundsLike(w) || w.toLowerCase();
/** For each word of `a` its place in `b`, in the same order; -1: it is not there. */
export function places(a: readonly string[], b: readonly string[]): number[] {
  const d = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const out = a.map(() => -1); for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) out[i++] = j++; else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; return out;
}
/** Both heard the same: enough of the longer answer, or, where one stopped early, most of the shorter one. */
export function agree(a: string, b: string): boolean {
  const x = wordsOf(a).map(sounds), y = wordsOf(b).map(sounds), both = places(x, y).filter(j => j >= 0).length;
  return both / Math.max(1, x.length, y.length) >= SPOKEN || (both >= 3 && both / Math.min(x.length, y.length) >= 1 / 2);
}
const SMALL = new Set([...SMALL_WORDS, 'um', 'umm', 'uh', 'हाँ', 'हां', 'तो', 'और', 'भी', 'है', 'हैं', 'था', 'थी', 'थे', 'ને', 'છે', 'તો']);
const says = (text: string, words: readonly string[]): boolean => words.some(w => !SMALL.has(w.toLowerCase())) || NOT.test(text);
type Sentence = { from: number; end: number; first: number; last: number };
/** The sentences of a text, by letters and by words; `last` is behind the last word. */
function sentencesOf(text: string): { words: { text: string; from: number; end: number }[]; list: Sentence[] } {
  const words = [...text.matchAll(WORD)].map(m => ({ text: m[0], from: m.index, end: m.index + m[0].length })), list: Sentence[] = [];
  for (const m of text.matchAll(/[^.?!।\n]*(?:[.?!।\n]+(?=\s|$)\s*|[.?!।\n]+|$)/g)) {
    if (!m[0]) continue; const from = m.index, end = from + m[0].length, first = words.findIndex(w => w.from >= from), last = words.filter(w => w.from < end).length;
    if (first >= 0 && last > first) list.push({ from, end, first, last }); else if (list.length) list[list.length - 1].end = end;
  }
  return { words, list };
}
/** What both heard is sure, all else is unsure. A sentence the other one heard differently carries its wording (`other`); one that only the other heard becomes words of its own. `others` empty: nobody else listened, so nothing is sure. Of several, one that heard harm is asked, else the one that heard most alike. */
export function compare(parts: readonly WordsPart[], others: readonly string[]): WordsPart[] {
  const whole = parts.map(p => p.text).join(' '), alike = (o: string) => places(wordsOf(whole).map(sounds), wordsOf(o).map(sounds)).filter(j => j >= 0).length, other = [...others].sort((a, b) => Number(!!safetyOf(b)) - Number(!!safetyOf(a)) || alike(b) - alike(a))[0]?.normalize('NFC').trim() ?? '', same = !!other && agree(whole, other);
  const mine = parts.flatMap((p, part) => { const text = p.text.normalize('NFC'), { words, list } = sentencesOf(text); return list.map(s => ({ part, at: p.at, text: text.slice(s.from, s.end).trim(), words: words.slice(s.first, s.last).map(w => w.text) })); });
  const own = mine.flatMap((s, n) => s.words.map(text => ({ text, n }))), theirs = sentencesOf(other), sentenceAt = theirs.words.map((_, j) => theirs.list.findIndex(s => j >= s.first && j < s.last));
  const at = places(own.map(w => sounds(w.text)), theirs.words.map(w => sounds(w.text))), /** Which of our sentences each word of the other belongs to; -1: none. */ belongs = theirs.words.map(() => -1), /** Behind which of our sentences a sentence of the other stands alone. */ alone = new Map<number, string[]>();
  at.forEach((j, i) => { if (j >= 0) belongs[j] = own[i].n; }); const met = new Set(belongs.filter(n => n >= 0));
  let before = -1; const cut = (first: number, last: number) => other.slice(theirs.words[first].from, theirs.words[last]?.from).trim();
  theirs.list.forEach(s => {
    const known = belongs.slice(s.first, s.last).filter(n => n >= 0);
    if (known.length) { /* A word they do not share goes with the word before it, at the beginning with the one behind it. */ let n = known[0]; for (let j = s.first; j < s.last; j++) { if (belongs[j] >= 0) n = belongs[j]; else belongs[j] = n; } before = Math.max(...known); return; }
    // Nothing in it is shared: it is the other's wording of our next sentence, if that one met nothing either, or a sentence only the other heard.
    const next = before + 1; if (next < mine.length && !met.has(next)) { met.add(next); belongs.fill(next, s.first, s.last); before = next; return; }
    const text = cut(s.first, s.last); if (says(text, theirs.words.slice(s.first, s.last).map(w => w.text))) alone.set(before, [...(alone.get(before) ?? []), text]);
  });
  const span = mine.map((_, n) => { const first = belongs.indexOf(n), last = belongs.lastIndexOf(n) + 1; return first < 0 ? '' : cut(first, last); }), used = new Set(at.filter(j => j >= 0));
  // Harm is asked about the whole sentence as the other one heard it, also where it runs over two of ours.
  theirs.list.forEach(s => { const text = cut(s.first, s.last), ours = [...new Set(belongs.slice(s.first, s.last))].filter(n => n >= 0); if (safetyOf(text) && ours.length && !ours.some(n => safetyOf(span[n]) || safetyOf(mine[n].text))) ours.forEach(n => { span[n] = text; }); });
  let i = 0; const out: (WordsPart & { part: number })[] = [], extra = (n: number) => alone.get(n)?.forEach(text => out.push({ at: mine[Math.max(0, n)]?.at ?? 0, text, unsure: wordsOf(text), part: -1 }));
  extra(-1);
  mine.forEach((s, n) => {
    const from = i, unsure = s.words.filter((_, k) => !same || at[from + k] < 0); i += s.words.length;
    const more = belongs.flatMap((b, j) => (b === n && !used.has(j) ? [theirs.words[j].text] : [])), harm = !!safetyOf(s.text) !== !!safetyOf(span[n]), tell = !!span[n] && (harm || turned(s.text, unsure, span[n]) || says(more.join(' '), more) || (!same && span[n] !== s.text));
    const last = out[out.length - 1], piece = { at: s.at, text: s.text, ...(unsure.length && { unsure }), ...(tell && { other: span[n] }), part: s.part };
    // Sentences of one piece stay one piece, unless one of them carries a wording of its own.
    if (last && last.part === s.part && !last.other && !tell) { last.text += ` ${s.text}`; if (unsure.length) last.unsure = [...(last.unsure ?? []), ...unsure]; } else out.push(piece);
    extra(n);
  });
  return out.map(({ part: _part, ...p }) => p);
}
