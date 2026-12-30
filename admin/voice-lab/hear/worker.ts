// Runs a speech engine beside the page, so that the page never stands still. It reaches no address: its header says connect-src 'none', and every file is handed to it by the page. A classic script, no export here.
import { openNeedle, type NeedleModule } from './needle.ts';
import { serve, type FromWorker, type ToWorker } from './serve.ts';

const me = globalThis as unknown as { importScripts(...url: string[]): void; createNeedle(o: { wasmBinary: Uint8Array; print(): void; printErr(): void }): Promise<NeedleModule>; postMessage(m: FromWorker): void; onmessage: ((e: { data: ToWorker }) => void) | null };
// The maker's program is loaded as the worker starts, so a worker that stands by needs no network later.
me.importScripts('needle/needle.js');
const hear = serve(m => me.postMessage(m), { open: async ([model, wasmBinary]) => openNeedle(await me.createNeedle({ wasmBinary, print() {}, printErr() {} }), model) });
me.onmessage = e => { void hear(e.data); };
