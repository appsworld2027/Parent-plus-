// The transcript in rows for a list that draws only what is on the screen. A long stretch is cut, so that one row never holds hundreds of words.
import type { Transcript, Voice, Word } from '../core/types.ts';

export type Row = { key: string; kind: 'words'; from: number; to: number; words: Word[]; voice: Voice; /** The same stretch of speech goes on. */ on: boolean } | { key: string; kind: 'gap'; from: number; to: number; why: string };
export const MOST = 24;
export function rowsOf(t: Transcript): Row[] {
  const out: Row[] = []; for (const u of t.utterances) for (let i = 0; i < u.words.length; i += MOST) { const words = u.words.slice(i, i + MOST); out.push({ key: `${u.id}-${i}`, kind: 'words', from: words[0].from, to: words.at(-1)!.to, words, voice: u.voice, on: i > 0 }); }
  for (const [i, g] of t.gaps.entries()) out.push({ key: `gap-${i}`, kind: 'gap', ...g }); return out.sort((a, b) => a.from - b.from);
}
/** The last place that has begun at this second; -1 before the first. */
export function lastBegun(all: readonly { from: number }[], at: number): number { let lo = 0, hi = all.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (all[mid].from <= at) lo = mid + 1; else hi = mid; } return lo - 1; }
/** Which word is spoken now. A word stays marked for at most a second of silence. */
export function placeOf(rows: Row[], at: number): { row: number; word: number } { const row = lastBegun(rows, at + 0.01), r = rows[row]; if (!r || r.kind === 'gap') return { row, word: -1 }; const word = lastBegun(r.words, at + 0.01); return { row, word: word >= 0 && at <= r.words[word].to + 1 ? word : -1 }; }
