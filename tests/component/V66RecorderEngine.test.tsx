// @vitest-environment happy-dom
// V6.6, one recorder for sound and video (src/voice/Recorder.tsx): pause does not count, a call or another app ends it, everything is given back, a video brings its sound beside it, and a refused camera or microphone says which.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWebEngine, whyNot } from '../../src/voice/Recorder';

type Track = { kind: string; stop: ReturnType<typeof vi.fn>; end: () => void; say: (n: string) => void; addEventListener: (n: string, f: () => void) => void };
const track = (kind: string): Track => { const heard: [string, () => void][] = [], say = (n: string) => heard.forEach(([m, f]) => { if (m === n) f(); }); return { kind, stop: vi.fn(), say, end: () => say('ended'), addEventListener: (n, f) => { heard.push([n, f]); } }; };
class Stream { constructor(public all: Track[]) {} getTracks() { return this.all; } getAudioTracks() { return this.all.filter(t => t.kind === 'audio'); } }
const BACK = { facingMode: 'environment', width: { ideal: 1280 } };
const T0 = 1_800_000_000_000;
let made: Rec[], given: Stream[], asked: unknown[];
class Rec { static isTypeSupported = (t: string) => /webm/.test(t); state = 'inactive'; mimeType: string; ondataavailable: ((e: { data: Blob }) => void) | null = null; onstop: (() => void) | null = null; onerror: (() => void) | null = null; calls: string[] = [];
  constructor(public stream: Stream, o?: { mimeType?: string }) { this.mimeType = o?.mimeType ?? 'audio/webm'; made.push(this); }
  start() { this.state = 'recording'; } pause() { this.state = 'paused'; this.calls.push('pause'); } resume() { this.state = 'recording'; this.calls.push('resume'); }
  stop() { if (this.state === 'inactive') return; this.state = 'inactive'; queueMicrotask(() => { this.ondataavailable?.({ data: new Blob([this.mimeType]) }); this.onstop?.(); }); } }
beforeEach(() => { vi.useFakeTimers({ now: T0, toFake: ['Date', 'setTimeout', 'clearTimeout'] }); made = []; given = []; asked = []; vi.stubGlobal('MediaRecorder', Rec); vi.stubGlobal('MediaStream', Stream);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async (want: { video?: unknown; audio?: unknown }) => { asked.push(want); const s = new Stream([...(want.video ? [track('video')] : []), ...(want.audio ? [track('audio')] : [])]); given.push(s); return s; } } }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const at = (ms: number) => vi.setSystemTime(T0 + ms);

describe('sound', () => {
  it('a pause does not count, neither while it lasts nor afterwards', async () => {
    const e = createWebEngine()!; await e.start(); at(10_000); expect(e.seconds()).toBe(10); e.pause(); at(70_000); expect(e.seconds()).toBe(10); e.resume(); at(75_000); expect(e.seconds()).toBe(15);
    const got = await e.stop(); expect(got.seconds).toBe(15); expect(made[0].calls).toEqual(['pause', 'resume']); expect(given[0].all[0].stop).toHaveBeenCalled();
  });
  it('stopped while paused gives what was said before the pause', async () => { const e = createWebEngine()!; await e.start(); at(4000); e.pause(); at(60_000); const got = await e.stop(); expect(got.seconds).toBe(4); expect(got.blob.size).toBeGreaterThan(0); });
  it('pause and resume twice, or before anything began, change nothing', async () => { const e = createWebEngine()!; e.pause(); e.resume(); expect(e.seconds()).toBe(0); await e.start(); at(2000); e.resume(); e.pause(); e.pause(); at(5000); e.resume(); e.resume(); at(6000); expect(e.seconds()).toBe(3); });
});
describe('what was recorded so far, for the draft on the phone', () => {
  // A real recorder hands over what is new since it was last asked.
  class Live extends Rec { n = 0; requestData() { const d = new Blob([`p${++this.n}`], { type: this.mimeType }); queueMicrotask(() => { this.ondataavailable?.({ data: d }); this.told?.(); }); } told?: () => void; addEventListener(_: string, f: () => void) { this.told = f; } }
  it('everything since the start, without ending it, and Stop still gives the whole', async () => {
    vi.stubGlobal('MediaRecorder', Live); const e = createWebEngine()!; expect(await e.soFar()).toBeNull(); await e.start(); at(5000); const a = (await e.soFar())!; expect([await a.blob.text(), a.seconds, a.mime]).toEqual(['p1', 5, 'audio/webm']); expect(made[0].state).toBe('recording');
    at(10_000); e.pause(); at(50_000); const b = (await e.soFar())!; expect([await b.blob.text(), b.seconds]).toEqual(['p1p2', 10]); expect(await (await e.stop()).blob.text()).toBe('p1p2audio/webm');
  });
  it('of a video only its sound', async () => { vi.stubGlobal('MediaRecorder', Live); const e = createWebEngine('video')!; await e.open('environment'); await e.start(); at(5000); expect((await e.soFar())!.mime).toBe('audio/webm'); expect((made[0] as Live).n).toBe(0); });
  it('left meanwhile: nothing', async () => { vi.stubGlobal('MediaRecorder', Live); const e = createWebEngine()!; await e.start(); at(5000); const wait = e.soFar(); e.cancel(); expect(await wait).toBeNull(); });
});
describe('video', () => {
  it('shows the camera first, records only when asked, and brings the sound beside the video', async () => {
    const e = createWebEngine('video')!; const s = await e.open('environment'); expect(s).toBe(given[0]); expect(asked).toEqual([{ video: BACK, audio: true }]); expect(made).toHaveLength(0);
    await e.start(); expect(asked).toHaveLength(1); expect(made).toHaveLength(2); at(12_000); e.pause(); expect(made.map(r => r.state)).toEqual(['paused', 'paused']); e.resume();
    const got = await e.stop(); expect(got.mime).toBe('video/webm'); expect(got.sound?.type).toBe('audio/webm'); expect(got.seconds).toBe(12); expect(given[0].all.every(t => t.stop.mock.calls.length)).toBe(true);
  });
  it('turning the camera round gives the first one back', async () => { const e = createWebEngine('video')!; await e.open('environment'); await e.open('user'); expect(given[0].all.every(t => t.stop.mock.calls.length)).toBe(true); expect(given[1].all.some(t => t.stop.mock.calls.length)).toBe(false); expect(asked[1]).toMatchObject({ video: { facingMode: 'user' } }); });
  it('a photo asks for no microphone', async () => { const e = createWebEngine('photo')!; await e.open('environment'); expect(asked).toEqual([{ video: BACK }]); });
  it('closed while the browser still asks: the camera is given back at once', async () => { const e = createWebEngine('video')!, wait = e.open('environment'); e.cancel(); await expect(wait).rejects.toThrow('Cancelled'); expect(given[0].all.every(t => t.stop.mock.calls.length)).toBe(true); });
  it('another app takes the camera while it only shows: the sheet is told', async () => { const lost = vi.fn(), e = createWebEngine('video')!; await e.open('environment', lost); given[0].all[0].end(); expect(lost).toHaveBeenCalledTimes(1); });
  it('left while recording: nothing is given to anybody and the camera goes off', async () => { const e = createWebEngine('video')!; await e.open('environment'); await e.start(); e.cancel(); expect(given[0].all.every(t => t.stop.mock.calls.length)).toBe(true); expect(e.seconds()).toBe(0); });
});
describe('something is taken away in the middle', () => {
  it('only the camera goes, by another app or a withdrawn permission: the recording ends and what was filmed is there', async () => { const ended = vi.fn(), e = createWebEngine('video')!; await e.open('environment'); await e.start(ended); at(5000); given[0].all[0].end(); await Promise.resolve(); await Promise.resolve(); expect(ended).toHaveBeenCalledTimes(1); const got = await e.stop(); expect(got.blob.size).toBeGreaterThan(0); expect(got.seconds).toBe(5); expect(given[0].all.every(t => t.stop.mock.calls.length)).toBe(true); });
  it('a call silences the microphone for longer than two seconds: it ends; a shorter silence changes nothing', async () => {
    const ended = vi.fn(), e = createWebEngine()!; await e.start(ended); given[0].all[0].say('mute'); vi.advanceTimersByTime(1500); given[0].all[0].say('unmute'); vi.advanceTimersByTime(5000); expect(ended).not.toHaveBeenCalled();
    given[0].all[0].say('mute'); await vi.advanceTimersByTimeAsync(2100); expect(ended).toHaveBeenCalledTimes(1); expect((await e.stop()).blob.size).toBeGreaterThan(0);
  });
});
it('a camera that was taken before Start already ends two seconds later instead of filming black', async () => { const ended = vi.fn(), e = createWebEngine('video')!; await e.open('environment'); (given[0].all[0] as unknown as { muted: boolean }).muted = true; await e.start(ended); await vi.advanceTimersByTimeAsync(2100); expect(ended).toHaveBeenCalledTimes(1); });
describe('what a browser cannot do', () => {
  it('no recorder at all (older Safari): no sound and no video, a photo still', () => { vi.stubGlobal('MediaRecorder', undefined); expect([createWebEngine(), createWebEngine('video'), createWebEngine('photo')].map(Boolean)).toEqual([false, false, true]); });
  it('a recorder that knows no video kind: no video, sound still', () => { const was = Rec.isTypeSupported; Rec.isTypeSupported = t => /audio/.test(t); try { expect([createWebEngine('video'), createWebEngine()].map(Boolean)).toEqual([false, true]); } finally { Rec.isTypeSupported = was; } });
  it('a camera without a microphone films without sound; a refusal is not asked twice', async () => {
    const ask = vi.fn(async (want: { audio?: unknown; video?: unknown }) => { if (want.audio) throw Object.assign(new Error('x'), { name: 'NotFoundError' }); const s = new Stream([track('video')]); given.push(s); return s; }); Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: ask } });
    const e = createWebEngine('video')!; await e.open('environment'); await e.start(); expect((await e.stop()).sound).toBeNull(); expect(ask).toHaveBeenCalledTimes(2);
    ask.mockClear(); ask.mockRejectedValue(Object.assign(new Error('x'), { name: 'NotAllowedError' })); await expect(createWebEngine('video')!.open('environment')).rejects.toThrow(); expect(ask).toHaveBeenCalledTimes(1);
  });
});
it('says whether it was refused or is not there', () => { expect([{ name: 'NotAllowedError' }, { name: 'SecurityError' }, { name: 'NotFoundError' }, { name: 'NotReadableError' }, new Error('x')].map(whyNot)).toEqual(['off', 'off', 'none', 'off', 'off']); });
