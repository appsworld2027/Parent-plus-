// Shruti by Udgam Labs, on this device: Hindi, English and both mixed. The model comes once from the maker; the sound never leaves.
import type { How, Pcm, Result, Transcriber, Transcript, Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { isKept, type Boxes, type Model } from './model.ts';
import { liveClock, samplesOf } from './score.ts';
import type { FromWorker, ToWorker } from './serve.ts';

export const SHRUTI: Model = { url: 'https://huggingface.co/udgamlabs/Shruti/resolve/29e4af5a84e9cd9361f161f6ee7f1b137e2c1072/shruti.cact', bytes: 29_546_527, sha256: 'b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065' };
export const megabytes = (n: number): string => `${Math.max(1, Math.round(n / 1_000_000))} MB`;
export type Port = { post(m: ToWorker): void; onmessage: ((m: FromWorker) => void) | null; onerror: (() => void) | null; end(): void };
type Parts = { model: Model; start(): Port; kept(): Promise<boolean>; /** Empty, or why this browser cannot. */ can(): string; now(): number };
/** The words of a run as the contract wants them; a new piece begins after a pause. */
export function transcript(engine: string, words: Word[], ms: number, live: { firstMs: number | null; lagMs: number | null } = { firstMs: null, lagMs: null }): Result<Transcript> {
  if (!words.length) return { ok: false, code: 'NO_SPEECH' }; const pieces: Transcript['pieces'] = [];
  for (const w of words) { const p = pieces.at(-1); if (p && w.from - p.to < 0.6) { p.text += ` ${w.text}`; p.to = Math.max(p.to, w.to); } else pieces.push({ from: w.from, to: w.to, text: w.text }); }
  return { ok: true, engine, text: words.map(w => w.text).join(' '), pieces, words, ms, ...live };
}

const browser: Parts = {
  model: SHRUTI, now: () => performance.now(), kept: () => isKept(SHRUTI, (globalThis as { caches?: Boxes }).caches ?? null),
  can: () => (typeof Worker === 'function' && typeof WebAssembly === 'object' && typeof BigInt === 'function' && !!globalThis.crypto?.subtle ? '' : 'This browser is too old for an engine that runs on the phone itself.'),
  start() { const w = new Worker('/admin/voice/worker.js'), p: Port = { post: m => w.postMessage(m), onmessage: null, onerror: null, end: () => w.terminate() }; w.onmessage = e => p.onmessage?.(e.data as FromWorker); w.onerror = () => p.onerror?.(); return p; },
};
export function shruti(parts: Partial<Parts> = {}): Transcriber {
  const d = { ...browser, ...parts }, id = 'shruti'; let port: Port | null = null, count = 0, line: Promise<unknown> = Promise.resolve(); const waiting = new Map<number, (m: FromWorker) => void>();
  const end = (code: 'STOPPED' | 'NOT_HERE') => { port?.end(); port = null; const all = [...waiting]; waiting.clear(); for (const [n, then] of all) then({ id: n, is: 'failed', code }); };
  const open = (): Port => { if (port) return port; port = d.start(); port.onmessage = m => { waiting.get(m.id)?.(m); }; port.onerror = () => end('NOT_HERE'); return port; };
  /** One question to the worker, until it is done or stopped. Stopping ends the worker: a calculation cannot be interrupted otherwise. */
  const ask = (m: ToWorker, how: How, also?: (m: FromWorker) => void) => new Promise<Extract<FromWorker, { is: 'done' | 'failed' }>>(then => {
    const stop = () => end('STOPPED'); if (how.signal.aborted) return then({ id: m.id, is: 'failed', code: 'STOPPED' }); how.signal.addEventListener('abort', stop, { once: true });
    waiting.set(m.id, r => { if (r.is === 'done' || r.is === 'failed') { waiting.delete(m.id); how.signal.removeEventListener('abort', stop); then(r); } else also?.(r); });
    try { open().post(m); } catch { end('NOT_HERE'); }
  });
  const load = (how: How) => ask({ id: ++count, do: 'load', model: d.model }, how, m => { if (m.is === 'progress') how.progress?.(m.part); });
  /** One after the other: the engine has room for one. */
  const turn = (): Promise<() => void> => { const before = line; let free = () => {}; line = new Promise<void>(r => { free = r; }); return before.then(() => free); };
  const told = (i: { language: string; names: string[] }) => ({ language: i.language === 'en' || i.language === 'hi' ? i.language : null, keywords: i.names.map(n => n.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n') || null });
  return {
    option: { id, kind: 'transcriber', name: 'Shruti', place: 'phone', service: null, sound: 'stays', cost: 'Free', limit: 'No limit. It hears Hindi, English and both mixed; it writes no full stops and no capitals.', maker: 'https://huggingface.co/udgamlabs/Shruti', licence: 'Apache-2.0', scoreTrusted: true, live: true, download: d.model.bytes },
    async status() { const why = d.can(); if (why) return { state: 'not-on-this-phone', why }; return (await d.kept()) ? { state: 'ready', why: '' } : { state: 'needs-download', why: `${megabytes(d.model.bytes)} come once from the maker’s page and then stay on this phone.` }; },
    async run(input, how) {
      if (d.can()) return { ok: false, code: 'NOT_HERE' }; const samples = samplesOf(input.sound); if (!samples) return { ok: false, code: 'NOT_SOUND' };
      const free = await turn(); try { const l = await load(how); if (l.is === 'failed') return { ok: false, code: l.code }; const r = await ask({ id: ++count, do: 'hear', samples, ...told(input) }, how); return r.is === 'failed' ? { ok: false, code: r.code } : transcript(id, r.words, r.ms); } finally { free(); }
    },
    async live(input, words, how) {
      if (d.can()) return { ok: false, code: 'NOT_HERE' }; const free = await turn(), l = await load(how); if (l.is === 'failed') { free(); return { ok: false, code: l.code }; }
      const n = ++count, clock = liveClock(d.now), begun = d.now(); let end_: Promise<Result<Transcript>> | null = null, over = false;
      const all = ask({ id: n, do: 'live', ...told(input) }, how, m => { if (m.is !== 'words' || over) return; const text = m.words.map(w => w.text).join(' '); if (text) words({ text, words: m.words }); clock.shown(text, m.covered); });
      void all.then(() => { over = true; free(); });
      const send = (p: Pcm) => { if (over || end_) return; clock.sound(p); port?.post({ id: n, do: 'feed', samples: Float32Array.from(p.samples, x => x / 32768) }); };
      return { ok: true, hearing: { feed: send, finish: () => (end_ ??= (async () => { if (!over) port?.post({ id: n, do: 'finish' }); const r = await all; return r.is === 'failed' ? { ok: false, code: r.code } : transcript(id, r.words, Math.round(d.now() - begun), { firstMs: clock.firstMs(), lagMs: clock.lagMs() }); })()), cancel: () => { if (!over) end('STOPPED'); } } };
    },
  };
}
