// How good a recording is, worked out on the phone: the live level with its advice, and the report afterwards (VL-A-03, VL-A-11).
import { LAB, type Processing, type Quality } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

const FLOOR = -100, /** A second whose loudest part is below this was too quiet. */ QUIET = -45, /** Loud noise: a second that never gets quieter than this. */ LOUD = -35;
const PART = LAB.rate / 20, FULL = 32100;
const dbOf = (s: Int16Array, from = 0, to = s.length): number => { let sum = 0; for (let i = from; i < to; i++) sum += s[i] * s[i]; return to > from && sum ? Math.max(FLOOR, 10 * Math.log10(sum / (to - from) / 32768 ** 2)) : FLOOR; };
/** 0 (silence, or below -60 dB) to 1 (full). */
export const loudness = (s: Int16Array): number => Math.max(0, Math.min(1, (dbOf(s) + 60) / 60));

export type Advice = '' | 'quiet' | 'noisy';
/** Give it every level with its second. It speaks only after 2 whole seconds, and stops as soon as the reason is gone. After a pause take a new one. */
export function advice(): (level: number, at: number) => Advice {
  const seen: { level: number; at: number }[] = []; let since: number | null = null;
  return (level, at) => {
    since ??= at; seen.push({ level, at }); while (seen.length && seen[0].at < at - 2) seen.shift(); if (at - since < 2 - 1e-6) return '';
    const all = seen.map(s => s.level).sort((a, b) => a - b), most = all.at(-1)!, least = all[0];
    return most < 0.35 ? 'quiet' : least > 0.42 && most - least < 0.3 ? 'noisy' : '';
  };
}

const middle = (list: number[], part: number) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * part))] : FLOOR; };
export function qualityOf(samples: Int16Array, more: { missing: number; asked: Processing; on: Processing }): Quality {
  const parts: number[] = [], seconds: { loudest: number; quietest: number }[] = []; let clipped = 0;
  for (let i = 0; i < samples.length; i += PART) { const to = Math.min(samples.length, i + PART); let top = 0; for (let k = i; k < to; k++) if (Math.abs(samples[k]) >= FULL) top++; if (top >= 3) clipped++; parts.push(dbOf(samples, i, to)); }
  for (let i = 0; i < parts.length; i += 20) { const s = parts.slice(i, i + 20); if (s.length >= 10 || !i) seconds.push({ loudest: Math.max(...s), quietest: Math.min(...s) }); }
  // A rest between two sentences is no fault: a quiet second counts only beside another quiet one.
  const quiet = seconds.map(s => s.loudest < QUIET), still = quiet.filter((q, i) => q && (quiet[i - 1] || quiet[i + 1] || seconds.length === 1)).length, round = (x: number) => Math.round(x * 10) / 10;
  return { seconds: samples.length / LAB.rate, missing: round(more.missing), tooQuiet: seconds.length ? still / seconds.length : 0, tooLoud: parts.length ? clipped / parts.length : 0, noise: round(middle(parts, 0.1)), speech: round(middle(parts, 0.9)),
    loudAt: seconds.flatMap((s, i) => (s.quietest > LOUD ? [i] : [])), asked: more.asked, on: more.on };
}
