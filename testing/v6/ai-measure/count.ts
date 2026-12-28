// Counts for the measurement of 10-V6.6-CHANGES 6.5: wrong words, wrong names, sentences nobody said. No service is asked here.
import { disguise, soundsLike } from '../../../supabase/functions/_shared/review/names.ts';
const words = (t: string) => t.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
export type Same = Map<string, string>;
/** Words that are one word, whatever the script or spelling (notes.json, "same"). */
export const sameWords = (groups: readonly (readonly string[])[]): Same => new Map(groups.flatMap(g => g.map(w => [w.normalize('NFC').toLowerCase(), g[0].toLowerCase()] as const)));
const equal = (a: string, b: string, same: Same) => a === b || (same.get(a) ?? a) === (same.get(b) ?? b) || (a.length > 2 && b.length > 2 && soundsLike(a) === soundsLike(b));
/** The cheapest way from the text to what was heard: pairs of places, null where a word is missing or added. */
function align(a: string[], b: string[], same: Same): [number | null, number | null][] {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_x, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j - 1] + (equal(a[i - 1], b[j - 1], same) ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
  const out: [number | null, number | null][] = []; let i = a.length, j = b.length;
  while (i || j) { if (i && j && d[i][j] === d[i - 1][j - 1] + (equal(a[i - 1], b[j - 1], same) ? 0 : 1)) out.push([--i, --j]); else if (i && d[i][j] === d[i - 1][j] + 1) out.push([--i, null]); else out.push([null, --j]); }
  return out.reverse();
}
/** `words` in the text; `wrong`: changed, missing and added ones. `pairs` says which, for a person to look at. */
export function countWords(text: string, heard: string, same: Same): { words: number; wrong: number; pairs: string[] } {
  const a = words(text), b = words(heard), bad = align(a, b, same).filter(([i, j]) => i === null || j === null || !equal(a[i], b[j], same)); return { words: a.length, wrong: bad.length, pairs: bad.map(([i, j]) => `${i === null ? '(nothing)' : a[i]} → ${j === null ? '(nothing)' : b[j]}`) };
}
/** A name counts as heard when the app would know the child by it: the same rule as in review-sort. `asked`: heard in another spelling ("Arav" for Aarav), so the coach is asked who it is. */
export function countNames(names: readonly string[], heard: string): { names: number; lost: string[]; asked: string[] } {
  const found = (n: string) => { const d = disguise([{ id: 'x', names: [n] }]), who = d.hide(heard).labels.map(l => d.who(l)).filter(w => w?.ids.includes('x')); return who.some(w => w!.sure) ? 'sure' : who.length ? 'asked' : 'lost'; };
  return { names: names.length, lost: names.filter(n => found(n) === 'lost'), asked: names.filter(n => found(n) === 'asked') };
}
/** Sentences of which at most a third was in the text. */
export function inventedSentences(text: string, heard: string, same: Same): string[] {
  const a = words(text), parts = (heard.match(/[^.!?।\n]+[.!?।]*/g) ?? []).map(s => s.trim()).filter(s => words(s).length), b = parts.flatMap((s, n) => words(s).map(w => ({ w, n }))), right = parts.map(() => 0);
  for (const [i, j] of align(a, b.map(x => x.w), same)) if (i !== null && j !== null && equal(a[i], b[j].w, same)) right[b[j].n]++; return parts.filter((s, n) => right[n] <= words(s).length / 3);
}
