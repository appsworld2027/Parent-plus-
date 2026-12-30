// Sound of the Voice lab, worked out by hand: other rates become 16 kHz, the level advice and the quality report (VL-A-03, VL-A-11). Invented sound only.
import { describe, expect, it } from 'vitest';
import { LAB } from '../../supabase/functions/_shared/voice-lab/contract';
import { lookAtSound } from '../../supabase/functions/_shared/review/sound';
import { advice, loudness, qualityOf } from '../../admin/voice-lab/record/quality';
import { Resampler, toInts } from '../../admin/voice-lab/record/resample';
import { samplesOf, toWav } from '../../admin/voice-lab/wav';
import { join_, mixed, noise, silence, speechLike, tone } from '../../testing/voice-lab/support/sound';

const sine = (rate: number, hertz: number, seconds: number, loud = 0.5) => Float32Array.from({ length: Math.round(rate * seconds) }, (_, i) => loud * Math.sin(2 * Math.PI * hertz * i / rate));
const all = (r: Resampler, x: Float32Array, step = x.length) => { const out: number[] = []; for (let i = 0; i < x.length; i += step) out.push(...r.push(x.subarray(i, i + step))); out.push(...r.flush()); return out; };
const power = (x: number[]) => { const mid = x.slice(400, -400); return Math.sqrt(mid.reduce((s, v) => s + v * v, 0) / mid.length); };

describe('any rate becomes 16 kHz', () => {
  it.each([48000, 44100, 96000, 24000, 16000, 8000])('from %i: the same length, the same loudness, the same moment', rate => {
    const out = all(new Resampler(rate), sine(rate, 1000, 0.5)); expect(Math.abs(out.length - 8000)).toBeLessThanOrEqual(1); expect(power(out)).toBeCloseTo(0.5 / Math.SQRT2, 2);
    for (const i of [2000, 4001, 6003]) expect(out[i]).toBeCloseTo(0.5 * Math.sin(2 * Math.PI * 1000 * i / 16000), 1);
  });
  it('what is too high for 16 kHz is taken away and does not come back as another tone', () => { expect(power(all(new Resampler(48000), sine(48000, 11000, 0.5)))).toBeLessThan(0.002); });
  it('in blocks of 128, as the phone gives it, it is the same as in one piece', () => { const x = sine(44100, 700, 0.3); expect(all(new Resampler(44100), x, 128)).toEqual(all(new Resampler(44100), x)); });
  it('nothing in, nothing out', () => { expect(all(new Resampler(48000), new Float32Array(0))).toEqual([]); });
  it('too loud stays at the edge instead of turning over', () => { expect([...toInts([2, -2, 0, 0.5])]).toEqual([32767, -32768, 0, 16384]); });
});
it('a WAV is what the server takes, and gives the same samples back', () => {
  const x = speechLike(2), w = toWav(x); expect(samplesOf(w)).toEqual(x); expect(lookAtSound(w)).toEqual({ kind: 'wav', video: false, seconds: 2 }); expect(toWav(silence(LAB.seconds)).length).toBeLessThanOrEqual(LAB.soundBytes);
});

describe('VL-A-03 "Come closer"', () => {
  const run = (a: ReturnType<typeof advice>, level: (i: number) => number, seconds: number, from = 0) => { let last = ''; for (let i = 0; i < seconds * 10; i++) last = a(level(i), from + i / 10); return last; };
  const talk = (i: number) => (i % 3 ? 0.75 : 0.25);
  it('good talk: nothing', () => { expect(run(advice(), talk, 6)).toBe(''); });
  it('too quiet: only after 2 seconds, and gone as soon as it is loud enough', () => { const a = advice(); expect(run(a, () => 0.2, 1.8)).toBe(''); expect(run(a, () => 0.2, 0.5, 1.8)).toBe('quiet'); expect(a(0.75, 2.4)).toBe(''); });
  it('too noisy: loud without a rest for 2 seconds; gone when it is quiet between the words again', () => { const a = advice(); expect(run(a, () => 0.62, 1.8)).toBe(''); expect(run(a, () => 0.62, 0.5, 1.8)).toBe('noisy'); expect(run(a, talk, 2.2, 2.4)).toBe(''); });
  it('one loud knock in a quiet room is not talk that was heard well for long', () => { const a = advice(); a(0.9, 0); expect(run(a, () => 0.1, 2.3, 0.1)).toBe('quiet'); });
  it('the level of real samples: silence is 0, full is 1, talk stands between', () => { expect(loudness(silence(0.1))).toBe(0); expect(loudness(tone(0.1, 440, 1))).toBeGreaterThan(0.94); const l = loudness(speechLike(0.2, 0.3)); expect(l).toBeGreaterThan(0.5); expect(l).toBeLessThan(0.9); });
});

describe('VL-A-11 the quality report', () => {
  const none = { voiceIsolation: null, noiseSuppression: null, autoGainControl: null, echoCancellation: null }, of = (s: Int16Array, missing = 0) => qualityOf(s, { missing, asked: none, on: none });
  it('good talk', () => { const q = of(speechLike(10)); expect(q.seconds).toBe(10); expect([q.missing, q.tooQuiet, q.tooLoud, q.loudAt]).toEqual([0, 0, 0, []]); expect(q.noise).toBeLessThan(-70); expect(q.speech).toBeGreaterThan(-25); });
  it('hands on the seconds missing and what the phone says about processing', () => { const on = { ...none, noiseSuppression: true, autoGainControl: false }; expect(qualityOf(speechLike(2), { missing: 1.26, asked: none, on })).toMatchObject({ missing: 1.3, on }); });
  it('a third of it whispered far away: too quiet for a third of the time', () => { expect(of(join_(speechLike(8), speechLike(4, 0.002))).tooQuiet).toBeCloseTo(4 / 12, 1); });
  it('a rest between two sentences is not "too quiet"', () => { expect(of(join_(speechLike(5), silence(1), speechLike(5))).tooQuiet).toBeLessThan(0.1); });
  it('clipping is found, and only where it is', () => { const loud = speechLike(3, 4); expect(of(join_(speechLike(9), loud)).tooLoud).toBeGreaterThan(0.08); expect(of(join_(speechLike(9), loud)).tooLoud).toBeLessThan(0.26); expect(of(tone(3, 440, 0.9)).tooLoud).toBe(0); });
  it('steady noise raises the noise figure', () => { const q = of(mixed(speechLike(8), noise(8, 0.05))); expect(q.noise).toBeGreaterThan(-35); expect(q.noise).toBeLessThan(-28); });
  it('the seconds with loud noise, for the doubtful words', () => { const burst = join_(silence(4), noise(2, 0.3), silence(4)); expect(of(mixed(speechLike(10), burst)).loudAt).toEqual([4, 5]); });
  it('noise all the time: every second', () => { expect(of(mixed(speechLike(3), noise(3, 0.3))).loudAt).toEqual([0, 1, 2]); });
  it('nothing at all: no number is invented', () => { const q = of(silence(3)); expect([q.tooQuiet, q.tooLoud, q.noise, q.speech, q.loudAt]).toEqual([1, 0, -100, -100, []]); expect(of(new Int16Array(0))).toMatchObject({ seconds: 0, tooQuiet: 0 }); });
});
