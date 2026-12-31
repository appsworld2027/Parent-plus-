// Hearing a class again only fills: what was written stays as it is, new words come only where no old words stand. So nothing can be lost, and no result has to be judged better than another. No React and no files here.
import type { Piece, Transcript, Utterance, Word } from '../core/types.ts';

type Span = { from: number; to: number };
export type Gap = Transcript['gaps'][number];
/** Over each other? A word without a length counts at its one moment. */
const meets = (a: Span, b: Span) => (a.from < b.to && a.to > b.from) || (a.from === a.to && a.from >= b.from && a.from <= b.to);

/** The parts of the new hearing at times where no old words stand. A stretch is cut only between words, by their own times. `mark` makes their names new, so that a summary of the old words never points at them. */
export function fresh(old: readonly Utterance[], next: readonly Utterance[], mark: string): Utterance[] {
  const stands = old.filter(u => u.words.length), out: Utterance[] = [];
  for (const u of next) {
    if (!u.words.length) continue; const near = stands.filter(o => meets(o, u) || u.words.some(w => meets(w, o))), id = `${mark}-${u.id}`; if (!near.length) { out.push({ ...u, id }); continue; }
    let run: Word[] = [], n = 0; const close = () => { if (run.length) out.push({ ...u, id: `${id}-${n++}`, from: run[0].from, to: run.at(-1)!.to, words: run }); run = []; };
    for (const w of u.words) { if (near.some(o => meets(w, o))) { close(); continue; } if (run.length && near.some(o => o.from >= run.at(-1)!.to && o.to <= w.from)) close(); run.push(w); }
    close();
  }
  return out;
}

const flat = (all: readonly Span[]): Span[] => { const out: Span[] = []; for (const x of [...all].filter(s => s.to > s.from).sort((a, b) => a.from - b.from)) { const last = out.at(-1); if (last && x.from <= last.to) last.to = Math.max(last.to, x.to); else out.push({ from: x.from, to: x.to }); } return out; };
const cross = <T extends Span>(a: readonly T[], b: readonly Span[]): T[] => a.flatMap(x => b.flatMap(y => { const from = Math.max(x.from, y.from), to = Math.min(x.to, y.to); return to > from ? [{ ...x, from, to }] : []; }));
/** What this hearing did not hear: its gaps, and what lies before its beginning and after its end (up to a second is rounding). */
const missed = (t: Transcript, end: number): Gap[] => [...t.gaps, ...[{ from: 0, to: t.from }, { from: t.to, to: end }].filter(x => x.to - x.from > 1).map(x => ({ ...x, why: 'Not heard yet' }))];
/** What neither hearing heard, with the newer reason. */
export const stillMissed = (old: Transcript | null, next: Transcript, end: number): Gap[] => (old ? cross(missed(next, end), flat(missed(old, end))) : missed(next, end)).sort((a, b) => a.from - b.from);
/** Seconds that were recorded with sound and that no engine finished hearing. */
export function unheardOf(t: Transcript | null, pieces: readonly Piece[], end: number): number { const sound = flat(pieces.filter(p => !p.silenced)), left = t ? cross(sound, flat(missed(t, end))) : sound; return left.reduce((n, x) => n + x.to - x.from, 0); }
