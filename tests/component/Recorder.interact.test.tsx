// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { Recorder, type RecorderEngine } from '../../src/voice/Recorder';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const audio = { blob: new Blob(['x']), seconds: 5, mime: 'audio/webm' };
const engine = (over: Partial<RecorderEngine> = {}): RecorderEngine => ({ start: vi.fn(async () => {}), stop: vi.fn(async () => audio), cancel: vi.fn(), ...over });
const mount = async (p: any) => { await act(async () => { root.render(<Recorder maxSeconds={180} {...p} />); }); await flush(); };
beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });
describe('Recorder', () => {
  it('start, stop and upload reports the note id', async () => {
    const e = engine(); const upload = vi.fn(async () => ({ voiceNoteId: 'vn1' })); const done = vi.fn();
    await mount({ engine: e, upload, onUploaded: done });
    await click('Start recording'); expect(e.start).toHaveBeenCalled(); expect(el('Stop recording')).not.toBeNull();
    await click('Stop recording'); expect(upload).toHaveBeenCalledWith(audio); expect(done).toHaveBeenCalledWith('vn1');
  });
  it('auto-stops at 180 seconds', async () => {
    const e = engine(); const upload = vi.fn(async () => ({ voiceNoteId: 'v' }));
    await mount({ engine: e, upload, onUploaded: vi.fn() });
    await click('Start recording');
    await act(async () => { vi.advanceTimersByTime(179_000); }); expect(e.stop).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(1_000); }); await flush();
    expect(e.stop).toHaveBeenCalledTimes(1); expect(upload).toHaveBeenCalledTimes(1);
  });
  it('failed upload keeps the recording and Try again retries without re-recording', async () => {
    const e = engine(); const upload = vi.fn().mockRejectedValueOnce(new Error('The recording could not be uploaded. Try again.')).mockResolvedValueOnce({ voiceNoteId: 'vn2' });
    const done = vi.fn(); await mount({ engine: e, upload, onUploaded: done });
    await click('Start recording'); await click('Stop recording');
    expect(text()).toContain('could not be uploaded'); expect(done).not.toHaveBeenCalled();
    await click('Try again'); expect(upload).toHaveBeenCalledTimes(2); expect(e.stop).toHaveBeenCalledTimes(1); expect(done).toHaveBeenCalledWith('vn2');
  });
  it('permission denied shows a plain message and offers upload instead', async () => {
    const e = engine({ start: vi.fn(async () => { throw Object.assign(new Error('d'), { name: 'NotAllowedError' }); }) });
    await mount({ engine: e, upload: vi.fn(), onUploaded: vi.fn(), allowFileUpload: true });
    await click('Start recording');
    expect(text()).toContain('Microphone access was denied'); expect(el('Start recording')).not.toBeNull(); expect(el('Upload a recording')).not.toBeNull();
  });
  it('no engine (platform cannot record) shows only the upload fallback', async () => {
    await mount({ engine: null, upload: vi.fn(), onUploaded: vi.fn(), allowFileUpload: true });
    expect(el('Start recording')).toBeNull(); expect(el('Upload a recording')).not.toBeNull(); expect(text()).toContain('cannot record');
  });
  it('unmount while recording cancels the engine', async () => {
    const e = engine(); await mount({ engine: e, upload: vi.fn(), onUploaded: vi.fn() });
    await click('Start recording'); await act(async () => { root.unmount(); }); expect(e.cancel).toHaveBeenCalled(); root = createRoot(host);
  });
  it('an uploaded file whose length cannot be read still uploads (after 3 s) instead of hanging on Saving', async () => {
    const g = globalThis as any; const realAudio = g.Audio; const realUrl = g.URL.createObjectURL;
    g.Audio = class { preload = ''; onloadedmetadata: any = null; onerror: any = null; set src(_v: string) { /* never reports a length */ } };
    g.URL.createObjectURL = () => 'blob:x'; g.URL.revokeObjectURL = () => {};
    try {
      const upload = vi.fn(async () => ({ voiceNoteId: 'vnf' })); const done = vi.fn();
      await mount({ engine: null, upload, onUploaded: done, allowFileUpload: true });
      const input = el('Upload a recording') as HTMLInputElement;
      const file = new File(['x'], 'note.wav', { type: 'audio/wav' });
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
      expect(upload).not.toHaveBeenCalled();
      await act(async () => { vi.advanceTimersByTime(3000); }); await flush();
      expect(upload).toHaveBeenCalledWith(expect.objectContaining({ seconds: 0, mime: 'audio/wav' })); expect(done).toHaveBeenCalledWith('vnf');
    } finally { g.Audio = realAudio; g.URL.createObjectURL = realUrl; }
  });
});
