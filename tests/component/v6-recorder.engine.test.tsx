// @vitest-environment happy-dom
// The recorder when the microphone ends by itself: a call comes in, a headset is pulled out (F2 of the review of 975c411e5). Fictional data only.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWebEngine } from '../../src/voice/Recorder';

/** As a browser does it: stop() on a recorder that is no longer running throws, and its last words and "stop" have come already. */
class Mic { static last: Mic; state = 'inactive'; mimeType = 'audio/webm;codecs=opus'; ondataavailable: any = null; onstop: any = null; onerror: any = null; words = 'sound';
  constructor(readonly stream: any) { Mic.last = this; } start() { this.state = 'recording'; }
  end() { this.state = 'inactive'; setTimeout(() => { this.ondataavailable?.({ data: new Blob([this.words]) }); this.onstop?.(); }); }
  stop() { if (this.state === 'inactive') throw new DOMException('not recording', 'InvalidStateError'); this.end(); } }
const track = { stop: vi.fn() }, tick = () => new Promise(ok => setTimeout(ok, 5));
beforeEach(() => { track.stop.mockClear(); vi.stubGlobal('MediaRecorder', Mic); vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track] }) } }); });
afterEach(() => { vi.unstubAllGlobals(); });
describe('createWebEngine', () => {
  it('Done after the microphone ended by itself gives what was recorded', async () => { const e = createWebEngine()!; await e.start(); Mic.last.end(); await tick(); const got = await e.stop(); expect([got.blob.size, got.mime]).toEqual([5, 'audio/webm']); expect(track.stop).toHaveBeenCalled(); });
  it('and says at once that it ended', async () => { const e = createWebEngine()!, ended = vi.fn(); await e.start(ended); expect(ended).not.toHaveBeenCalled(); Mic.last.end(); await tick(); expect(ended).toHaveBeenCalledTimes(1); });
  it('a stop the coach asked for, or a recording that was left, is not told as an end', async () => { const e = createWebEngine()!, ended = vi.fn(); await e.start(ended); expect((await e.stop()).blob.size).toBe(5); await e.start(ended); e.cancel(); await tick(); expect(ended).not.toHaveBeenCalled(); });
  it('with nothing recorded it fails, so that the coach is told', async () => { const e = createWebEngine()!; await e.start(); Mic.last.words = ''; Mic.last.end(); await tick(); await expect(e.stop()).rejects.toThrow(); });
  it('left while it is stopping: nobody is told anything', async () => { const e = createWebEngine()!, told = vi.fn(); await e.start(); void e.stop().then(told, told); e.cancel(); await tick(); await tick(); expect(told).not.toHaveBeenCalled(); });
  it('a recorder that never says it stopped is not waited for: what came is used, or it fails', async () => {
    vi.useFakeTimers(); try { const e = createWebEngine()!; await e.start(); Mic.last.ondataavailable({ data: new Blob(['abc']) }); Mic.last.stop = () => {}; const job = e.stop(); await vi.advanceTimersByTimeAsync(3000); expect((await job).blob.size).toBe(3); } finally { vi.useRealTimers(); }
  });
  it('a recording that ends with an error gives what was said: the browser hands it over after the error (QA-DEF-14997)', async () => {
    const e = createWebEngine()!, ended = vi.fn(); await e.start(ended); const mic = Mic.last; mic.state = 'inactive'; mic.onerror({}); expect(ended).toHaveBeenCalledTimes(1); const job = e.stop(); setTimeout(() => { mic.ondataavailable({ data: new Blob(['sound']) }); mic.onstop(); }, 5);
    expect((await job).blob.size).toBe(5); expect(track.stop).toHaveBeenCalled(); expect(ended).toHaveBeenCalledTimes(1);
  });
});
