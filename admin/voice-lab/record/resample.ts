// Any sample rate becomes 16 kHz: a windowed sinc, so tones too high for 16 kHz are taken away instead of coming back as others. Used by the sound tap (block by block) and for a chosen file.
import { LAB } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a), WIDE = 32;

export class Resampler {
  private readonly up: number; private readonly down: number; private readonly half: number; private readonly cut: number; private readonly kernels = new Map<number, Float64Array>();
  /** Input still needed; `base` is the place of its first sample. */ private held: Float32Array; private base: number; private next = 0; private total = 0;
  constructor(from: number, to: number = LAB.rate) {
    const r = Math.round(from), g = gcd(r, to); this.up = to / g; this.down = r / g; const slow = Math.min(1, to / r); this.cut = 0.94 * slow; this.half = Math.ceil(WIDE / slow); this.held = new Float32Array(this.half); this.base = -this.half;
  }
  private kernel(phase: number): Float64Array {
    let k = this.kernels.get(phase); if (k) return k; k = new Float64Array(2 * this.half); const part = phase / this.up; let sum = 0;
    for (let i = 0; i < k.length; i++) { const x = i - this.half + 1 - part, w = Math.abs(x) >= this.half ? 0 : 0.42 + 0.5 * Math.cos(Math.PI * x / this.half) + 0.08 * Math.cos(2 * Math.PI * x / this.half); k[i] = w * (x === 0 ? this.cut : Math.sin(Math.PI * this.cut * x) / (Math.PI * x)); sum += k[i]; }
    for (let i = 0; i < k.length; i++) k[i] /= sum; this.kernels.set(phase, k); return k;
  }
  private run(end: number): Float32Array {
    const out: number[] = [], top = this.base + this.held.length;
    for (;;) { const at = this.next * this.down, whole = Math.floor(at / this.up); if (whole >= end || whole + this.half >= top) break; const k = this.kernel(at % this.up), from = whole - this.half + 1 - this.base; let s = 0; for (let i = 0; i < k.length; i++) s += k[i] * this.held[from + i]; out.push(s); this.next++; }
    const keep = Math.max(0, Math.min(this.held.length, Math.floor(this.next * this.down / this.up) - this.half + 1 - this.base)); this.held = this.held.slice(keep); this.base += keep; return Float32Array.from(out);
  }
  private take(x: Float32Array) { const all = new Float32Array(this.held.length + x.length); all.set(this.held); all.set(x, this.held.length); this.held = all; }
  push(x: Float32Array): Float32Array { if (this.up === this.down) return x.slice(); this.take(x); this.total += x.length; return this.run(Infinity); }
  /** The rest, once nothing more comes. */
  flush(): Float32Array { if (this.up === this.down || !this.total) return new Float32Array(0); this.take(new Float32Array(this.half + 1)); return this.run(this.total); }
}
export const toInts = (x: ArrayLike<number>): Int16Array => { const out = new Int16Array(x.length); for (let i = 0; i < x.length; i++) out[i] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32768))); return out; };
