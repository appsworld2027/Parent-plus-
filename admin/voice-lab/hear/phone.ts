// An engine that runs on this device: its files are fetched and checked here on the page, its work is done in a worker that reaches no address (CONTRACT section 7).
import type { How, LabError, Status, Transcriber } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { getModel, isKept, type Boxes, type Model } from './model.ts';
import type { FromWorker, ToWorker } from './serve.ts';

export const megabytes = (n: number): string => `${Math.max(1, Math.round(n / 1_000_000))} MB`;
/** The model is kept, the maker's program is not: it is fetched each time the page opens, and after a run that ended its worker. */
export const NO_PROGRAM: Status = { state: 'not-on-this-phone', why: 'Not just now: the small program of this engine is not loaded, and it needs a connection for a moment. The model is safe on this phone and is not downloaded again. Connect, then this engine is ready by itself.' };
export type Port = { post(m: ToWorker, move?: Transferable[]): void; onmessage: ((m: FromWorker) => void) | null; onerror: (() => void) | null; end(): void };
export type PhoneParts = { /** Fetched once, kept, checked before each use; the first is the model. */ files: Model[]; fetch: typeof fetch; boxes: Boxes | null; start(): Port; /** Empty, or why this browser cannot. */ can(): string; now(): number };
/** `standBy`: called as the page opens. */
export type PhoneTranscriber = Transcriber & { standBy(): Promise<void> };
/** `program`: the worker loads this engine's own program as it starts. */
export const browserParts = (program: string): Omit<PhoneParts, 'files'> => ({
  fetch: (...a) => fetch(...a), boxes: (globalThis as { caches?: Boxes }).caches ?? null, now: () => performance.now(),
  can: () => (typeof Worker === 'function' && typeof WebAssembly === 'object' && typeof BigInt === 'function' && !!globalThis.crypto?.subtle ? '' : 'This browser is too old for an engine that runs on the phone itself.'),
  start() { const w = new Worker('/admin/voice/worker.js', { name: program }), p: Port = { post: (m, move = []) => w.postMessage(m, move), onmessage: null, onerror: null, end: () => w.terminate() }; w.onmessage = e => p.onmessage?.(e.data as FromWorker); w.onerror = () => p.onerror?.(); return p; },
});

export function onPhone(d: PhoneParts) {
  type End = Extract<FromWorker, { is: 'done' | 'failed' }>;
  let port: Port | null = null, spare: Port | null = null, loaded: Port | null = null, held: Uint8Array[] | null = null, count = 0, line: Promise<unknown> = Promise.resolve(); const waiting = new Map<number, (m: FromWorker) => void>();
  const bytes = d.files.reduce((n, f) => n + f.bytes, 0), everyKept = async () => (await Promise.all(d.files.map(f => isKept(f, d.boxes)))).every(Boolean);
  const end = (code: 'STOPPED' | 'NOT_HERE') => { port?.end(); port = loaded = null; const all = [...waiting]; waiting.clear(); for (const [n, then] of all) then({ id: n, is: 'failed', code }); };
  const open = (): Port => { if (port) return port; const p = (port = spare ?? d.start()); spare = null; p.onmessage = m => { waiting.get(m.id)?.(m); }; p.onerror = () => { if (port === p) end('NOT_HERE'); }; return p; };
  let rising: Promise<boolean> = Promise.resolve(false);
  /** A worker that has loaded its program already, so that the next run needs no network. False: the program could not be fetched, which says nothing about this phone. */
  const rise = (): Promise<boolean> => (spare ? rising : (rising = new Promise(then => {
    try { const p = (spare = d.start()), no = () => { if (spare === p) spare = null; p.end(); then(false); }; p.onerror = no; p.onmessage = m => { if (m.is === 'failed') no(); else then(true); }; p.post({ id: 0, do: 'up' }); } catch { spare = null; then(false); }
  })));
  /** Waits at most three seconds. */
  const standBy = () => new Promise<void>(then => { const late = setTimeout(then, 3000); void rise().then(() => { clearTimeout(late); then(); }); });
  /** One question to the worker, until it is done or stopped. Stopping ends the worker: a calculation cannot be interrupted otherwise. */
  const ask = (m: ToWorker, how: How, also?: (m: FromWorker) => void, move?: Transferable[]) => new Promise<End>(then => {
    const stop = () => end('STOPPED'); if (how.signal.aborted) return then({ id: m.id, is: 'failed', code: 'STOPPED' }); how.signal.addEventListener('abort', stop, { once: true });
    waiting.set(m.id, r => { if (r.is === 'done' || r.is === 'failed') { waiting.delete(m.id); how.signal.removeEventListener('abort', stop); then(r); } else also?.(r); });
    try { open().post(m, move); } catch { end('NOT_HERE'); }
  });
  /** Null: the engine stands ready with its model. `fetching` false: only what lies on the device is used. */
  const load = async (how: How, fetching = true): Promise<LabError | null> => {
    if (loaded && loaded === port) return null; let files = held;
    if (!files) {
      files = []; let before = 0;
      for (const f of d.files) { const g = await getModel(f, { fetch: fetching ? d.fetch : () => Promise.reject(new TypeError('not now')), boxes: d.boxes, signal: how.signal, progress: p => how.progress?.((before + p * f.bytes) / bytes) }); if (!g.ok) return g.code; files.push(g.bytes); before += f.bytes; }
      if (!(await everyKept())) held = files;
    }
    if (!port) { const up = await new Promise<boolean>(then => { how.signal.addEventListener('abort', () => then(true), { once: true }); void rise().then(then); }); if (how.signal.aborted) return 'STOPPED'; if (!up) return 'OFFLINE'; }
    const r = await ask({ id: ++count, do: 'load', files }, how, undefined, held ? undefined : files.map(f => f.buffer as ArrayBuffer)); if (r.is === 'failed') return r.code; loaded = port; /* Before `ready`, so that nothing is fetched while it listens. */ await standBy(); return how.signal.aborted ? 'STOPPED' : null;
  };
  /** One after the other: the engine has room for one. */
  const turn = (): Promise<() => void> => { const before = line; let free = () => {}; line = new Promise<void>(r => { free = r; }); return before.then(() => free); };
  const kept = async () => !!held || (await everyKept());
  return {
    bytes, ask, load, turn, standBy, /** Whether a run can begin without a network. */ up: () => !!(spare ?? port), /** The files are here; whether they are still right is seen when they are used. */ kept, /** For the moment the page opens: the program is fetched while there is a connection, but only for a model that is here. */ prepare: async () => { if (!d.can() && (await kept())) await standBy(); }, next: () => ++count, end, post: (m: ToWorker) => port?.post(m),
    /** Ready only after the engine itself has answered. Looking never downloads. */
    async status(size: string): Promise<Status> {
      const why = d.can(); if (why) return { state: 'not-on-this-phone', why }; if (loaded && loaded === port) return { state: 'ready', why: '' }; const needs: Status = { state: 'needs-download', why: size };
      const free = await turn(); try { if (!held && !(await everyKept())) return needs; const bad = await load({ signal: new AbortController().signal }, false); return !bad ? { state: 'ready', why: '' } : bad === 'DOWNLOAD' ? needs : bad === 'OFFLINE' ? NO_PROGRAM : { state: 'not-on-this-phone', why: 'The engine did not start here. Reload the page to try again.' }; } finally { free(); }
    },
  };
}
