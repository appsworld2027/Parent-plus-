// The sound tap: runs beside the page in the browser's sound thread, takes what the microphone gives at the phone's own rate and hands the page blocks of 0.1 second at 16 kHz. Built as public/admin/voice/tap.js.
import { LAB } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { Resampler, toInts } from './resample.ts';

/** What the page says to the tap. `pause`: hand over the open block, then hear nothing. `end`: the same, then `null` as the last word. */
export type ToTap = 'pause' | 'resume' | 'end';
declare const sampleRate: number;
declare const registerProcessor: (name: string, what: unknown) => void;
declare class AudioWorkletProcessor { readonly port: MessagePort }
const BLOCK = LAB.rate / 10;

class Tap extends AudioWorkletProcessor {
  private readonly down = new Resampler(sampleRate); private readonly block = new Float32Array(BLOCK); private n = 0; private hears = true; private over = false;
  constructor() {
    super();
    this.port.onmessage = (e: MessageEvent<ToTap>) => {
      if (this.over) return; if (e.data === 'resume') { this.hears = true; return; }
      if (e.data === 'end') { this.fill(this.down.flush()); this.over = true; } this.hears = false; this.send(); if (this.over) this.port.postMessage(null);
    };
  }
  private send() { if (!this.n) return; const s = toInts(this.block.subarray(0, this.n)); this.n = 0; this.port.postMessage(s, [s.buffer]); }
  private fill(x: Float32Array) { for (let i = 0; i < x.length;) { const some = Math.min(BLOCK - this.n, x.length - i); this.block.set(x.subarray(i, i + some), this.n); this.n += some; i += some; if (this.n === BLOCK) this.send(); } }
  /** The node asks for one channel, so the browser has mixed them already. */
  process(inputs: Float32Array[][]): boolean { const x = inputs[0]?.[0]; if (x && this.hears && !this.over) this.fill(this.down.push(x)); return !this.over; }
}
registerProcessor('voice-lab-tap', Tap);
