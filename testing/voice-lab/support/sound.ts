// Invented sound for the Voice lab tests, made by script: nobody's voice, the same samples every time. 16 kHz, 16 bit, one channel, like every recording of the lab.
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { toWav } from '../../../admin/voice-lab/wav.ts';

export const RATE = 16_000;
const of = (seconds: number, at: (t: number, i: number) => number): Int16Array => Int16Array.from({ length: Math.round(seconds * RATE) }, (_, i) => Math.max(-32768, Math.min(32767, Math.round(at(i / RATE, i) * 32767))));
/** Chance that is the same on every run. */
export function dice(seed = 1): () => number { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const silence = (seconds: number) => of(seconds, () => 0);
export const tone = (seconds: number, hertz = 440, loud = 0.3) => of(seconds, t => loud * Math.sin(2 * Math.PI * hertz * t));
export const noise = (seconds: number, loud = 0.1, seed = 1) => { const d = dice(seed); return of(seconds, () => loud * (2 * d() - 1)); };
/** Shaped like talk: a buzzing voice in syllables, four a second, with a short rest after every second. No words. */
export const speechLike = (seconds: number, loud = 0.3) => of(seconds, t => {
  const syllable = (t * 4) % 1, open = t % 1 > 0.85 ? 0 : Math.sin(Math.PI * Math.min(1, syllable / 0.8)) ** 2 * (syllable < 0.8 ? 1 : 0), pitch = 140 + 20 * Math.sin(t * 2);
  return loud * open * (0.6 * Math.sin(2 * Math.PI * pitch * t) + 0.3 * Math.sin(2 * Math.PI * pitch * 4 * t) + 0.1 * Math.sin(2 * Math.PI * pitch * 9 * t));
});
export const join_ = (...parts: Int16Array[]) => { const all = new Int16Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all; };
export const mixed = (a: Int16Array, b: Int16Array) => a.map((x, i) => Math.max(-32768, Math.min(32767, x + (b[i] ?? 0))));
export const wav = (samples: Int16Array): Uint8Array => toWav(samples);
/** What Chromium's pretend microphone plays, again and again: ten seconds of speechLike. */
export function microphoneFile(): string { const dir = join(tmpdir(), 'voice-lab-tests'), file = join(dir, `microphone-${process.pid}.wav`); mkdirSync(dir, { recursive: true }); writeFileSync(file, wav(speechLike(10))); return file; }
