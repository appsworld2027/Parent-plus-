// The maker's speech engine (public/admin/voice/needle, unchanged) behind three plain calls, and the cuts we make in a live talk.
import { LAB, type Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { loudness } from './score.ts';

type Said = { word: string; start: number; end: number; probability: number };
/** `received`: seconds of the present stretch the engine has taken. */
export type Heard = { words: Said[]; pending: string; received: number };
export type Needle = { hear(samples: Float32Array, language: string | null, keywords: string | null): Heard; feed(samples: Float32Array, language: string | null, keywords: string | null): Heard; stop(): Heard };
export type NeedleModule = {
  HEAPU8: Uint8Array; UTF8ToString(p: number): string; _malloc(n: number): number; _free(p: number): void; _needle_last_error(): number; _needle_load(p: number, n: bigint): number; _needle_models(): number;
  _needle_transcribe(pcm: number, n: number, language: number, keywords: number, times: number, out: number, cap: number): number; _needle_stream_transcribe_process(pcm: number, n: number, language: number, keywords: number, out: number, cap: number): number; _needle_stream_transcribe_stop(out: number, cap: number): number;
};

/** Puts the model into a started engine. Throws when it is not taken. */
export function openNeedle(m: NeedleModule, model: Uint8Array): Needle {
  const put = (b: Uint8Array) => { const p = m._malloc(Math.max(4, b.length)); if (!p) throw new Error('memory'); m.HEAPU8.set(b, p); return p; }, text = (t: string | null) => (t ? put(new TextEncoder().encode(`${t}\0`)) : 0), cap = 1 << 20;
  const file = put(model); try { if (m._needle_load(file, BigInt(model.length)) < 0 || !(m._needle_models() & 2)) throw new Error('model'); } finally { m._free(file); }
  const call = (samples: Float32Array | null, language: string | null, keywords: string | null, go: (pcm: number, n: number, l: number, k: number, out: number) => number): Heard => {
    const all: number[] = [], keep = (p: number) => { if (p) all.push(p); return p; };
    try {
      const pcm = samples ? keep(put(new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength))) : 0, l = keep(text(language)), k = keep(text(keywords)), out = keep(m._malloc(cap)); if (!out) throw new Error('memory');
      if (go(pcm, samples?.length ?? 0, l, k, out) < 0) throw new Error('engine');
      const a = JSON.parse(m.UTF8ToString(out)) as Partial<Heard>; return { words: a.words ?? [], pending: a.pending ?? '', received: a.received ?? 0 };
    } finally { all.forEach(p => m._free(p)); }
  };
  return {
    hear: (s, language, keywords) => call(s, language, keywords, (p, n, l, k, out) => m._needle_transcribe(p, n, l, k, 1, out, cap)),
    feed: (s, language, keywords) => call(s, language, keywords, (p, n, l, k, out) => m._needle_stream_transcribe_process(p, n, l, k, out, cap)),
    stop: () => call(null, null, null, (_p, _n, _l, _k, out) => m._needle_stream_transcribe_stop(out, cap)),
  };
}

const word = (w: Said, after: number): Word => ({ text: w.word, from: w.start + after, to: w.end + after, timed: 'engine', score: Math.min(1, Math.max(0, w.probability)) });

/** The whole recording once, as the maker built it. Seen on 30 Dec 2026: it can leave out a whole sentence after a pause. Hearing that stretch again, or cutting at pauses beforehand, brought it back
 *  but added words nobody said in noise (3 of 17 noisy recordings), so neither is done: the page says where there was sound and no word (`unheard`). */
export const hearAll = (needle: Needle, samples: Float32Array, language: string | null, keywords: string | null): Word[] => needle.hear(samples, language, keywords).words.map(w => word(w, 0));

/** A live talk. The engine hears the open stretch again with every pass, so a long stretch is slow: it is closed at a pause after 5 seconds, at the latest after 15. */
export function talking(needle: Needle, language: string | null, keywords: string | null) {
  let waiting: Float32Array[] = [], after = 0, open = 0, loudest = -50; const sure: Word[] = [];
  const count = () => waiting.reduce((n, x) => n + x.length, 0);
  const take = (most: number) => { const all = new Float32Array(count()); let at = 0; for (const x of waiting) { all.set(x, at); at += x.length; } waiting = all.length > most ? [all.slice(most)] : []; return all.slice(0, most); };
  const close = () => { sure.push(...needle.stop().words.map(w => word(w, after))); after += open; open = 0; };
  const pass = () => {
    const s = take(20 * LAB.rate), h = needle.feed(s, language, keywords), last = loudness(s.slice(-0.4 * LAB.rate)), end = after + (open += s.length / LAB.rate); sure.push(...h.words.map(w => word(w, after)));
    loudest = Math.max(loudest, ...loudness(s)); let pending = h.pending.split(/\s+/).filter(Boolean);
    if (open >= 15 || (open >= 5 && last.length && Math.max(...last) < loudest - 25)) { close(); pending = []; }
    const from = sure.at(-1)?.to ?? 0; return { words: [...sure, ...pending.map((text): Word => ({ text, from, to: Math.max(from, end), timed: 'estimated', score: null }))], settled: sure.length, covered: end };
  };
  return { add: (s: Float32Array): void => { waiting.push(s); }, /** Enough for a pass. */ due: () => count() >= LAB.rate, pass, end: (): Word[] => { while (count()) pass(); close(); return sure; } };
}
