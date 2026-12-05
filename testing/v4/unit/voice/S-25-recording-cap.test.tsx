// @vitest-environment happy-dom
// S-25 A recording reaches 180 seconds: it stops by itself and uses what was said, with no loss; the coach sees why it stopped.
// Oracle: 05-scenarios.md S-25; prototype v4 `speak` rec: "Reached the 180 second limit. It stops and uses what was said." and drafts: "Reached 180 seconds. We used what was said."
// Fake timers drive the clock; the fake engine stands in for MediaRecorder. The real-browser leg is testing/v4/e2e/S-25-recording-cap.spec.ts.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { Recorder, type RecorderEngine } from '../../../../src/voice/Recorder';
import { createAndUploadVoiceNote, MAX_VOICE_SECONDS, type VoiceClient } from '../../../../src/voice/service';
import { blocked } from '../../helpers';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const advance = async (ms: number) => { await act(async () => { vi.advanceTimersByTime(ms); }); await flush(); };
const said = (seconds: number) => ({ blob: new Blob(['what-was-said']), seconds, mime: 'audio/webm' });
const engine = (seconds = 180): RecorderEngine & { stop: ReturnType<typeof vi.fn> } => ({ start: vi.fn(async () => {}), stop: vi.fn(async () => said(seconds)), cancel: vi.fn() }) as any;
const mount = async (p: any) => { await act(async () => { root.render(<Recorder {...p} />); }); await flush(); };
beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

describe('S-25 recorder 180 second cap', () => {
  it('S-25 T1 the cap is 180 seconds and the screen counts toward it', async () => {
    expect(MAX_VOICE_SECONDS).toBe(180);
    await mount({ engine: engine(), upload: vi.fn(), onUploaded: vi.fn() }); await click('Start recording');
    await advance(40_000); expect(text()).toContain('Recording… 40s of 180s');
  });

  it('S-25 T2 N1 at 179 s it is still recording; at 180 s it stops once and uploads exactly what the engine returned (no loss)', async () => {
    const e = engine(180); const upload = vi.fn(async () => ({ voiceNoteId: 'vn-1' })); const done = vi.fn();
    await mount({ engine: e, upload, onUploaded: done }); await click('Start recording');
    await advance(179_000); expect(e.stop).not.toHaveBeenCalled(); expect(el('Stop recording')).not.toBeNull(); expect(upload).not.toHaveBeenCalled();
    await advance(1_000);
    expect(e.stop).toHaveBeenCalledTimes(1); expect(upload).toHaveBeenCalledTimes(1);
    const sentAudio = (upload.mock.calls as any)[0][0]; expect(sentAudio.seconds).toBe(180); expect(sentAudio.mime).toBe('audio/webm'); expect(await sentAudio.blob.text()).toBe('what-was-said');
    expect(done).toHaveBeenCalledWith('vn-1');
  });

  it('S-25 T3 N1 a late stop (181.7 s reported by the engine) is trimmed to 180 s so the note is accepted, and the audio is still sent', async () => {
    const e = engine(181.7); const upload = vi.fn(async () => ({ voiceNoteId: 'vn-2' }));
    await mount({ engine: e, upload, onUploaded: vi.fn() }); await click('Start recording'); await advance(180_000);
    expect((upload.mock.calls as any)[0][0].seconds).toBe(180);
    expect(await (upload.mock.calls as any)[0][0].blob.text()).toBe('what-was-said');
  });

  it('S-25 T4 N2 a background tab whose timer fires 400 s late still stops once and uploads at most 180 s', async () => {
    const e = engine(400); const upload = vi.fn(async () => ({ voiceNoteId: 'vn-3' }));
    await mount({ engine: e, upload, onUploaded: vi.fn() }); await click('Start recording'); await advance(400_000);
    expect(e.stop).toHaveBeenCalledTimes(1); expect(upload).toHaveBeenCalledTimes(1); expect((upload.mock.calls as any)[0][0].seconds).toBe(180);
  });

  it('S-25 T5 N3 tapping Stop at the very moment the cap fires stops once and uploads once', async () => {
    const e = engine(180); const upload = vi.fn(async () => ({ voiceNoteId: 'vn-4' }));
    await mount({ engine: e, upload, onUploaded: vi.fn() }); await click('Start recording'); await advance(179_999);
    await act(async () => { el('Stop recording')!.click(); vi.advanceTimersByTime(1); }); await flush();
    expect(e.stop).toHaveBeenCalledTimes(1); expect(upload).toHaveBeenCalledTimes(1);
  });

  it('S-25 T6 N4 when the upload fails after the auto-stop the 180 s audio is kept and Try again re-sends the same audio without recording again', async () => {
    const e = engine(180); const upload = vi.fn().mockRejectedValueOnce(new Error('The recording could not be uploaded. Try again.')).mockResolvedValueOnce({ voiceNoteId: 'vn-5' }); const done = vi.fn();
    await mount({ engine: e, upload, onUploaded: done }); await click('Start recording'); await advance(180_000);
    expect(text()).toContain('The recording could not be uploaded. Try again.'); expect(done).not.toHaveBeenCalled();
    await click('Try again');
    expect(upload).toHaveBeenCalledTimes(2); expect((upload.mock.calls as any)[1][0]).toBe((upload.mock.calls as any)[0][0]); expect(e.stop).toHaveBeenCalledTimes(1); expect(done).toHaveBeenCalledWith('vn-5');
  });

  it('S-25 T7 an engine that cannot stop shows a plain message and does not upload a partial recording', async () => {
    const e = engine(); e.stop.mockRejectedValueOnce(new Error('boom')); const upload = vi.fn();
    await mount({ engine: e, upload, onUploaded: vi.fn() }); await click('Start recording'); await advance(180_000);
    expect(text()).toContain('The recording could not be saved. Try again.'); expect(upload).not.toHaveBeenCalled();
  });

  blocked('P38', 'S-25 T8 the coach sees why it stopped: "Reached 180 seconds. We used what was said."', async () => {
    let finish!: (v: { voiceNoteId: string }) => void; const upload = vi.fn(() => new Promise<{ voiceNoteId: string }>(r => { finish = r; }));
    await mount({ engine: engine(180), upload, onUploaded: vi.fn() }); await click('Start recording'); await advance(180_000);
    expect(text(), 'the screen must say the cap was reached (shown while saving)').toContain('Reached 180 seconds. We used what was said.');
    await act(async () => { finish({ voiceNoteId: 'x' }); }); await flush();
  }, 'V2');
});

describe('S-25 service boundary 179 / 180 / 181', () => {
  const client = () => { const rpc = vi.fn(async () => 'note-1'); const c: VoiceClient = { batchAcademy: async () => 'academy-1', rpc, upload: async () => {}, invoke: async () => ({ draftId: 'd', transcript: '', items: [], unassigned: '' }) }; return { c, rpc }; };
  it('S-25 T9 179 s and 180 s are accepted (sent as 179 and 180); 181 s is refused with "Recordings can be at most 180 seconds." and nothing is created', async () => {
    for (const s of [179, 180]) { const { c, rpc } = client(); await createAndUploadVoiceNote('batch-1', { blob: new Blob(['x']), seconds: s, mime: 'audio/webm' }, c); expect((rpc.mock.calls as any)[0][1].seconds).toBe(s); }
    const { c, rpc } = client();
    await expect(createAndUploadVoiceNote('batch-1', { blob: new Blob(['x']), seconds: 181, mime: 'audio/webm' }, c)).rejects.toThrow('Recordings can be at most 180 seconds.');
    expect(rpc).not.toHaveBeenCalled();
  });
});
