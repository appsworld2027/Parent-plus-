// IndicConformer Hindi in the worker: sound to features, the maker's program (onnxruntime-web, unchanged), its answer to words. Long sound is cut, for memory grows with the length heard at once.
import { LAB, type Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

type Tensor = { data: Float32Array; dims: readonly number[] };
/** What we use of onnxruntime-web. */
export type Runtime = { env: { wasm: { numThreads?: number; wasmBinary?: Uint8Array } }; Tensor: new (type: 'float32' | 'int64', data: Float32Array | bigint[], dims: number[]) => unknown; InferenceSession: { create(model: Uint8Array, o: { executionProviders: string[] }): Promise<{ run(feeds: Record<string, unknown>): Promise<{ logprobs: Tensor }> }> } };

const MOST = 20 * LAB.rate, LEAST = 5 * LAB.rate, FRAME = LAB.rate / 50, AROUND = 5;
/** Places in the sound, each sample in exactly one piece. A cut lies in the quietest fifth of a second between 10 and 20 seconds after the last one; without a pause it can go through a word.
 *  Measured on 30 Dec 2026: no more wrong words than uncut. Hearing each piece half a second or a second longer and sorting the words by time was worse. */
export function piecesOf(sound: Float32Array): { from: number; to: number }[] {
  const sum = [0]; for (let n = 0; (n + 1) * FRAME <= sound.length; n++) { let e = 0; for (let i = n * FRAME; i < (n + 1) * FRAME; i++) e += sound[i] ** 2; sum.push(sum[n] + e); }
  const out: { from: number; to: number }[] = []; let from = 0;
  while (sound.length - from > MOST) {
    const last = Math.floor(Math.min(from + MOST, sound.length - LEAST) / FRAME); let best = last, least = Infinity;
    for (let n = Math.ceil((from + MOST / 2) / FRAME); n <= last; n++) { const e = sum[Math.min(sum.length - 1, n + AROUND)] - sum[n - AROUND]; if (e <= least) { least = e; best = n; } }
    out.push({ from, to: best * FRAME }); from = best * FRAME;
  }
  out.push({ from, to: sound.length }); return out;
}

/* Features as the model was trained with: 80 bands of a 25 ms window every 10 ms, each band brought to mean 0 and spread 1. */
const SIZE = 512, WINDOW = 400, HOP = 160, BANDS = 80, GUARD = 2 ** -24;
const toMel = (f: number) => (f < 1000 ? f / (200 / 3) : 15 + Math.log(f / 1000) / (Math.log(6.4) / 27)), toHertz = (m: number) => (m < 15 ? m * 200 / 3 : 1000 * Math.exp((Math.log(6.4) / 27) * (m - 15)));
const bands = (): { first: number; weights: number[] }[] => {
  const top = toMel(LAB.rate / 2), edge = Array.from({ length: BANDS + 2 }, (_, i) => toHertz(top * i / (BANDS + 1)));
  return Array.from({ length: BANDS }, (_, m) => { const weights: number[] = []; let first = 0; for (let k = 0; k <= SIZE / 2; k++) { const f = k * LAB.rate / SIZE, v = Math.min((f - edge[m]) / (edge[m + 1] - edge[m]), (edge[m + 2] - f) / (edge[m + 2] - edge[m + 1])); if (v > 0) { if (!weights.length) first = k; weights.push(v * 2 / (edge[m + 2] - edge[m])); } } return { first, weights }; });
};
function fourier(re: Float64Array, im: Float64Array): void {
  for (let i = 1, j = 0; i < SIZE; i++) { let b = SIZE >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= SIZE; len <<= 1) { const a = -2 * Math.PI / len, h = len >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < SIZE; i += len) { const q = i + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[i] - x; im[q] = im[i] - y; re[i] += x; im[i] += y; } } }
}
function features(sound: Float32Array): { data: Float32Array; steps: number } {
  const n = sound.length, steps = Math.max(1, Math.floor(n / HOP)), sharp = sound.map((x, i) => (i ? x - 0.97 * sound[i - 1] : x)), bell = Float64Array.from({ length: WINDOW }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (WINDOW - 1))), all = bands(), off = (SIZE - WINDOW) >> 1, data = new Float32Array(BANDS * steps), re = new Float64Array(SIZE), im = new Float64Array(SIZE);
  for (let t = 0; t < steps; t++) {
    re.fill(0); im.fill(0); const start = t * HOP - SIZE / 2 + off; for (let i = 0; i < WINDOW; i++) { const j = start + i; if (j >= 0 && j < n) re[off + i] = sharp[j] * bell[i]; } fourier(re, im);
    all.forEach(({ first, weights }, m) => { let e = 0; weights.forEach((w, i) => { e += w * (re[first + i] ** 2 + im[first + i] ** 2); }); data[m * steps + t] = Math.log(e + GUARD); });
  }
  for (let m = 0; m < BANDS; m++) { const row = data.subarray(m * steps, (m + 1) * steps); let mean = 0, spread = 0; for (const x of row) mean += x / steps; for (const x of row) spread += (x - mean) ** 2; spread = Math.sqrt(spread / Math.max(1, steps - 1)) + 1e-5; for (let i = 0; i < steps; i++) row[i] = (row[i] - mean) / spread; }
  return { data, steps };
}

/** One answer step is 40 ms; the last sign of the list means "nothing", and ▁ begins a word. */
function wordsOf({ data, dims: [, steps, signs] }: Tensor, tokens: string[], after: number): Word[] {
  const out: Word[] = []; let before = signs - 1;
  for (let t = 0; t < steps; t++) {
    let best = 0; for (let v = 1; v < signs; v++) if (data[t * signs + v] > data[t * signs + best]) best = v;
    const sign = tokens[best] ?? ''; if (best !== signs - 1 && best !== before && !sign.startsWith('<')) {
      if (sign.startsWith('▁') || !out.length) out.push({ text: '', from: after + t * 0.04, to: 0, timed: 'engine', score: 1 });
      const w = out.at(-1)!; w.text += sign.replace('▁', ''); w.to = after + (t + 1) * 0.04; w.score = Math.min(w.score!, Math.exp(data[t * signs + best]));
    } before = best;
  }
  return out.filter(w => w.text);
}

/** `files`: the model, its signs, the engine; all checked by the page. */
export async function openConformer(program: Runtime, [model, signs, engine]: Uint8Array[]): Promise<{ words(sound: Float32Array): Promise<Word[]> }> {
  program.env.wasm.numThreads = 1; program.env.wasm.wasmBinary = engine; const tokens: string[] = [];
  for (const l of new TextDecoder().decode(signs).split('\n')) { const i = l.lastIndexOf(' '); if (i > 0) tokens[Number(l.slice(i + 1))] = l.slice(0, i); }
  const session = await program.InferenceSession.create(model, { executionProviders: ['wasm'] });
  return { async words(sound) {
    const out: Word[] = [];
    for (const { from, to } of piecesOf(sound)) { const { data, steps } = features(sound.subarray(from, to)), r = await session.run({ audio_signal: new program.Tensor('float32', data, [1, BANDS, steps]), length: new program.Tensor('int64', [BigInt(steps)], [1]) }); out.push(...wordsOf(r.logprobs, tokens, from / LAB.rate)); }
    return out;
  } };
}
