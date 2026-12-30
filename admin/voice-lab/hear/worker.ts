// Runs a speech engine beside the page, so that the page never stands still. It reaches no address: its header says connect-src 'none', and every file is handed to it by the page. A classic script, no export here.
import { openConformer, type Runtime } from './conformer.ts';
import { openNeedle, type NeedleModule } from './needle.ts';
import { serve, type FromWorker, type Tools, type ToWorker } from './serve.ts';

const me = globalThis as unknown as { /** Given by the page: which engine. */ name: string; location: Location; importScripts(...url: string[]): void; createNeedle(o: { wasmBinary: Uint8Array; print(): void; printErr(): void }): Promise<NeedleModule>; postMessage(m: FromWorker): void; onmessage: ((e: { data: ToWorker }) => void) | null };
// The maker's program is loaded as the worker starts, so a worker that stands by needs no network later.
function needle(): Tools { me.importScripts('needle/needle.js'); return { open: async ([model, wasmBinary]) => openNeedle(await me.createNeedle({ wasmBinary, print() {}, printErr() {} }), model) }; }
/** A module, so not with importScripts. Its address is made here: the build then leaves it a file of its own. */
function indic(): Tools { const program = import(new URL('onnx/ort.wasm.bundle.min.js', me.location.href).href) as Promise<Runtime>; program.catch(() => {}); return { up: () => program, open: async files => openConformer(await program, files) }; }
const hear = serve(m => me.postMessage(m), me.name === 'indic' ? indic() : needle());
me.onmessage = e => { void hear(e.data); };
