// What a listener said, as the page wants it: words with their second in the recording, stops and commas with their word (Transcript in contract.ts).
import type { Transcript, Word } from '../../_shared/voice-lab/contract.ts';
import type { Heard, HeardWord } from '../../_shared/review/services.ts';
import { cleanWords } from '../../_shared/review/sound.ts';

const letters = (t: string) => t.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
/** The words as they are written: a stop that stands alone goes to the word before it, at the beginning to the one behind it. */
function written(text: string): string[] {
  const out: string[] = []; let before = '';
  for (const t of text.split(/\s+/).filter(Boolean)) if (letters(t)) { out.push(before + t); before = ''; } else if (out.length) out[out.length - 1] += t; else before += t;
  return out;
}
/** For each written word its time by the engine, or null. The engine may cut one written word in up to four; both stay in order, and as many letters as possible find their time. */
function timesOf(words: readonly string[], heard: readonly HeardWord[]): ({ from: number; to: number } | null)[] {
  const a = words.map(letters), h = heard.map(w => ({ ...w, l: letters(w.text) })).filter(w => w.l), n = a.length, m = h.length, best = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1)), take = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    let top = Math.max(best[i + 1][j], best[i][j + 1]), k = 0;
    for (let c = 1, joined = ''; c <= 4 && j + c <= m; c++) { joined += h[j + c - 1].l; if (!a[i].startsWith(joined)) break; if (joined === a[i]) { const v = best[i + 1][j + c] + joined.length; if (v >= top) { top = v; k = c; } break; } }
    best[i][j] = top; take[i][j] = k;
  }
  const out: ({ from: number; to: number } | null)[] = a.map(() => null);
  for (let i = 0, j = 0; i < n && j < m;) { const k = take[i][j]; if (k) { out[i++] = { from: h[j].start, to: h[j + k - 1].end }; j += k; } else if (best[i + 1][j] >= best[i][j + 1]) i++; else j++; }
  return out;
}
const round = (s: number) => Math.round(s * 1000) / 1000;
/** `seconds`: of the sound that was sent. `back`: the second in the recording for a second in what was sent (silences are left out before sending). Null: nobody spoke. */
export function transcriptOf(engine: string, heard: readonly Heard[], seconds: number, back: (second: number) => number, ms: number): Transcript | null {
  // An engine's own score drops nothing. `start` carries the place in the list, so that a piece that stays is known again.
  const kept = cleanWords(heard.map((p, i) => ({ start: i, text: p.text, noSpeech: null, sure: null, repeats: p.repeats }))).parts, pieces: Transcript['pieces'] = [], words: Word[] = []; let before = 0;
  const place = (from: number, to: number) => { const f = round(back(from)); /* The end of a word right before a silence belongs before it. */ return { from: f, to: Math.max(f, round(back(Math.max(from, to - 0.02)) + Math.min(0.02, Math.max(0, to - from)))) }; };
  for (const { at: i, text } of kept) {
    const p = heard[i], said = written(text), start = Math.min(seconds, Math.max(before, p.start)), end = Math.min(seconds, Math.max(start, p.end ?? heard[i + 1]?.start ?? seconds)), known = timesOf(said, p.words ?? []); if (!said.length) continue;
    const at: { from: number; to: number; engine: boolean }[] = []; let now = start;
    for (let k = 0; k < said.length;) {
      const t = known[k]; if (t) { const from = Math.min(seconds, Math.max(now, t.from)), to = Math.min(seconds, Math.max(from, t.to)); at.push({ from, to, engine: true }); now = to; k++; continue; }
      // Words without a time share the room up to the next one that has one, by their length.
      let z = k; while (z < said.length && !known[z]) z++; const until = Math.max(now, Math.min(seconds, known[z]?.from ?? Math.max(end, now))), room = until - now, all = said.slice(k, z).reduce((s, w) => s + w.length, 0);
      for (; k < z; k++) { const to = now + (room * said[k].length) / all; at.push({ from: now, to, engine: false }); now = to; } now = until;
    }
    before = Math.max(now, end); if (known[known.length - 1]) before = now;
    at.forEach((t, k) => words.push({ text: said[k], ...place(t.from, t.to), timed: t.engine ? 'engine' : 'estimated', score: null }));
    const mine = words.slice(-said.length); pieces.push({ from: mine[0].from, to: mine[mine.length - 1].to, text: said.join(' ') });
  }
  return words.length ? { engine, text: words.map(w => w.text).join(' '), pieces, words, ms, firstMs: null, lagMs: null } : null;
}
