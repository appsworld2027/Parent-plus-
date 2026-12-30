// The prompt editor's own rules: which version a text is, and what two texts do not share (docs/product/voice-lab/CONTRACT.md, section 5).
import type { PromptVersion } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

export const NOT_SAVED = 'Edited, not saved';
/** Why nothing goes to our server while the list of names has a fault (Lab.namesFault). */
export const namesRefused = (why: string): string => `The names in My inputs cannot be used. ${why}`;
/** A text field writes every line end as one sign. */
const lines = (t: string) => t.replace(/\r\n?/g, '\n'), same = (a: string, b: string) => lines(a) === lines(b);
/** Found by comparing texts, letter for letter. */
export function promptOf(text: string, original: string, versions: readonly PromptVersion[]): { id: string | null; name: string } { if (same(text, original)) return { id: null, name: 'Original' }; const v = versions.find(x => same(x.instruction, text)); return v ? { id: v.id, name: v.name } : { id: null, name: NOT_SAVED }; }
/** What goes along with a run: null for the original. */
export const toSend = (text: string, original: string): string | null => (same(text, original) ? null : text);

export type Piece = { is: 'same' | 'out' | 'in'; text: string };
/** What stands only in the first text (`out`) and only in the second (`in`), word by word. Without `in` the pieces are the first text, without `out` the second. */
export function differences(one: string, two: string): Piece[] {
  const cut = (t: string) => t.match(/\s+|[\p{L}\p{M}\p{N}]+|[^\s\p{L}\p{M}\p{N}]/gu) ?? [], a = cut(one), b = cut(two), out: Piece[] = [], put = (is: Piece['is'], text: string) => { const last = out[out.length - 1]; if (last?.is === is) last.text += text; else out.push({ is, text }); };
  let start = 0, endA = a.length, endB = b.length; while (start < endA && start < endB && a[start] === b[start]) start++; while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  // The longest row of words both have, counted from the end.
  const n = endA - start, m = endB - start, wide = m + 1, long = new Uint16Array((n + 1) * wide); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) long[i * wide + j] = a[start + i] === b[start + j] ? long[(i + 1) * wide + j + 1] + 1 : Math.max(long[(i + 1) * wide + j], long[i * wide + j + 1]);
  for (const w of a.slice(0, start)) put('same', w); let i = 0, j = 0;
  while (i < n || j < m) if (i < n && j < m && a[start + i] === b[start + j]) { put('same', a[start + i]); i++; j++; } else if (i < n && (j === m || long[(i + 1) * wide + j] >= long[i * wide + j + 1])) put('out', a[start + i++]); else put('in', b[start + j++]);
  for (const w of a.slice(endA)) put('same', w); return together(out);
}
/** Changes with nothing but a space between them become one: first all that is gone, then all that came. */
function together(pieces: readonly Piece[]): Piece[] {
  const all: Piece[] = []; let gone = '', came = ''; const flush = () => { if (gone) all.push({ is: 'out', text: gone }); if (came) all.push({ is: 'in', text: came }); gone = came = ''; };
  pieces.forEach((p, i) => { if (p.is === 'out') gone += p.text; else if (p.is === 'in') came += p.text; else if ((gone || came) && !p.text.trim() && i < pieces.length - 1) { gone += p.text; came += p.text; } else { flush(); all.push(p); } }); flush(); return all;
}
