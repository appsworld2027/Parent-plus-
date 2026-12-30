// Runs the speech engine beside the page, so that the page never stands still. A classic script: the maker's engine is loaded with importScripts. No export here.
import type { Boxes } from './model.ts';
import { openNeedle, type NeedleModule } from './needle.ts';
import { serve, type FromWorker, type ToWorker } from './serve.ts';

const me = globalThis as unknown as { importScripts(...url: string[]): void; createNeedle(o: { wasmBinary: ArrayBuffer; print(): void; printErr(): void }): Promise<NeedleModule>; caches?: Boxes; postMessage(m: FromWorker): void; onmessage: ((e: { data: ToWorker }) => void) | null };
const hear = serve(m => me.postMessage(m), {
  fetch: (...a) => fetch(...a), boxes: me.caches ?? null,
  open: async model => { me.importScripts('needle/needle.js'); const r = await fetch('needle/needle.wasm'); if (!r.ok) throw new Error('NOT_HERE'); return openNeedle(await me.createNeedle({ wasmBinary: await r.arrayBuffer(), print() {}, printErr() {} }), model); },
});
me.onmessage = e => { void hear(e.data); };
