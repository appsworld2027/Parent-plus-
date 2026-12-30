// What the words tab counts. Everything here is worked out on the device from texts and samples; nothing is asked anywhere.
import { disguise, soundsLike } from '../../../supabase/functions/_shared/review/names.ts';
import { LAB, type Pcm, type Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

const WORD = /[\p{L}\p{M}\p{N}]+/gu, bare = (t: string) => t.normalize('NFC').toLowerCase(), wordsOf = (t: string) => bare(t).match(WORD) ?? [];
// The same rule as testing/v6/ai-measure/count.ts (a test compares the two): another spelling or other letters of the same sound are no mistake.
const equal = (a: string, b: string) => a === b || (a.length > 2 && b.length > 2 && soundsLike(a) === soundsLike(b));
/** The cheapest way from one text to the other: pairs of places, null where a word is missing or added. */
function align(a: string[], b: string[]): [number | null, number | null][] {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_x, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j - 1] + (equal(a[i - 1], b[j - 1]) ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
  const out: [number | null, number | null][] = []; let i = a.length, j = b.length;
  while (i || j) { if (i && j && d[i][j] === d[i - 1][j - 1] + (equal(a[i - 1], b[j - 1]) ? 0 : 1)) out.push([--i, --j]); else if (i && d[i][j] === d[i - 1][j] + 1) out.push([--i, null]); else out.push([null, --j]); }
  return out.reverse();
}

export type Measure = { /** Said. */ words: number; /** Changed, missing and added ones. */ wrong: number; percent: number; /** Null: no listed name was said. */ names: { said: number; right: number; lost: string[]; /** Heard in another spelling. */ asked: string[] } | null; /** Words nobody said, as heard. */ invented: string[] };
/** Null when nothing was typed: then no number may be shown. */
export function measure(truth: string, heard: string, names: readonly string[]): Measure | null {
  const a = wordsOf(truth), b = wordsOf(heard); if (!a.length) return null;
  const bad = align(a, b).filter(([i, j]) => i === null || j === null || !equal(a[i], b[j]));
  const found = (n: string, text: string) => { const d = disguise([{ id: 'x', names: [n] }]), who = d.hide(text).labels.map(l => d.who(l)).filter(w => w?.ids.includes('x')); return who.some(w => w!.sure) ? 'right' : who.length ? 'asked' : 'lost'; };
  const said = names.filter(n => n.trim() && found(n, truth) !== 'lost'), is = (what: string) => said.filter(n => found(n, heard) === what);
  return { words: a.length, wrong: bad.length, percent: Math.round(bad.length / a.length * 100), names: said.length ? { said: said.length, right: is('right').length, lost: is('lost'), asked: is('asked') } : null, invented: bad.filter(([i]) => i === null).map(([, j]) => b[j!]) };
}

export type Bit = { text: string; same: boolean };
/** Two texts beside each other; a word with no equal in the other text is marked. */
export function differences(a: string, b: string): { left: Bit[]; right: Bit[] } {
  const cut = (t: string) => t.normalize('NFC').split(/\s+/).filter(w => wordsOf(w).length), x = cut(a), y = cut(b), plain = (l: string[]) => l.map(w => wordsOf(w).join('')), p = plain(x), q = plain(y);
  const left = x.map(text => ({ text, same: false })), right = y.map(text => ({ text, same: false }));
  for (const [i, j] of align(p, q)) if (i !== null && j !== null && equal(p[i], q[j])) left[i].same = right[j].same = true;
  return { left, right };
}

/** The samples of a WAV as the lab keeps it (16 bit, one channel), -1 to 1. Null: not such a file. */
export function samplesOf(wav: Uint8Array): Float32Array | null {
  const v = new DataView(wav.buffer, wav.byteOffset, wav.byteLength), is = (at: number, t: string) => at + 4 <= wav.length && [...t].every((c, i) => wav[at + i] === c.charCodeAt(0));
  if (!is(0, 'RIFF') || !is(8, 'WAVE')) return null;
  for (let at = 12; at + 8 <= wav.length;) {
    const size = v.getUint32(at + 4, true);
    if (is(at, 'fmt ') && (v.getUint16(at + 8, true) !== 1 || v.getUint16(at + 10, true) !== 1 || v.getUint32(at + 12, true) !== LAB.rate || v.getUint16(at + 22, true) !== 16)) return null;
    if (is(at, 'data')) return Float32Array.from({ length: Math.floor(Math.min(size, wav.length - at - 8) / 2) }, (_, i) => v.getInt16(at + 8 + i * 2, true) / 32768);
    at += 8 + size + size % 2;
  }
  return null;
}

const FRAME = LAB.rate / 50;
/** Loudness of every 20 ms, dB below full scale. */
export const loudness = (s: Float32Array): number[] => Array.from({ length: Math.floor(s.length / FRAME) }, (_, n) => { let sum = 0; for (let i = n * FRAME; i < (n + 1) * FRAME; i++) sum += s[i] ** 2; return 10 * Math.log10(sum / FRAME + 1e-10); });
export type Span = { from: number; to: number };
/** Longer than a second, as loud as the speech, and no word there. Only where loud and quiet can be told apart and the engine gave the times; else nothing is claimed. It may be speech or another loud sound. */
export function unheard(sound: Float32Array, words: readonly Pick<Word, 'from' | 'to' | 'timed'>[]): Span[] {
  const loud = loudness(sound); if (!loud.length || words.some(w => w.timed !== 'engine')) return [];
  const sorted = [...loud].sort((a, b) => a - b), low = sorted[Math.floor(sorted.length * 0.05)], high = sorted[Math.floor(sorted.length * 0.9)]; if (high < -50 || high - low < 25) return [];
  const limit = high - 15, out: Span[] = []; let at = 0;
  for (const w of [...words].sort((a, b) => a.from - b.from).concat({ from: loud.length / 50, to: 0, timed: 'engine' })) {
    let from = Math.ceil(at * 50), to = Math.floor(w.from * 50); while (from < to && loud[from] < limit) from++; while (to > from && loud[to - 1] < limit) to--;
    if (to - from > 50 && loud.slice(from, to).filter(x => x >= limit).length > 25) out.push({ from: from / 50, to: to / 50 }); at = Math.max(at, w.to);
  }
  return out;
}

/** The clock of a live talk. `sound`: what the microphone gave; `shown`: words now on the page, and how many seconds of the talk they cover (null: the engine does not say). */
export function liveClock(now: () => number) {
  const fed: { until: number; at: number }[] = [], lags: number[] = []; let spoke: number | null = null, first: number | null = null;
  return {
    sound(p: Pcm): void {
      const at = now(), until = p.at + p.samples.length / LAB.rate; fed.push({ until, at }); if (spoke !== null) return;
      const n = loudness(Float32Array.from(p.samples, x => x / 32768)).findIndex(x => x > -45); if (n >= 0) spoke = at - (p.samples.length / LAB.rate - n / 50) * 1000;
    },
    shown(text: string, covered: number | null): void {
      if (!text.trim()) return; if (first === null && spoke !== null) first = now() - spoke;
      const f = covered === null ? undefined : fed.find(x => x.until >= covered - 0.001); if (f) lags.push(now() - (f.at - (f.until - covered!) * 1000));
    },
    /** From the moment speaking began until the first word stood there. */
    firstMs: (): number | null => (first === null ? null : Math.max(0, Math.round(first))),
    /** Usual time from saying to seeing. */
    lagMs: (): number | null => (lags.length ? Math.round([...lags].sort((a, b) => a - b)[Math.floor(lags.length / 2)]) : null),
  };
}
