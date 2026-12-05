// S-24 Transcription fails or times out: a retry is offered, the audio is kept (up to 24 hours), nothing is sent; audio is deleted after approve or discard.
// Oracle: 05-scenarios.md S-24; prototype v4 `speak` fail: "We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent." + Try again.
// This file is the function and service leg. Database retention: testing/v4/db/voice/S-24-audio-retention.test.ts. Screen: S-24-retry-screen.test.tsx.
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { createVoiceHandler, type VoiceDeps, type VoiceNote } from '../../../../supabase/functions/voice-draft/handler';
import { requestVoiceDraft, type VoiceClient } from '../../../../src/voice/service';
import { rosterOf, sample } from './voiceFixtures';

const uid = '11111111-1111-4111-8111-111111111111', noteId = '22222222-2222-4222-8222-222222222222';
const note: VoiceNote = { id: noteId, academyId: '33333333-3333-4333-8333-333333333333', ownerId: uid, batchId: 'b1', sessionDate: '2026-12-05', audioPath: '33333333-3333-4333-8333-333333333333/22222222-2222-4222-8222-222222222222.audio', mime: 'audio/webm' };
const GOOD = sample('P-1').transcript;
function deps(transcribe: VoiceDeps['transcriber'], over: Partial<VoiceDeps> = {}) {
  const d = { transcriber: transcribe, verifyUser: vi.fn(async () => ({ id: uid })), getNote: vi.fn(async () => note), reserveQuota: vi.fn(async () => 'ok' as const), loadAudio: vi.fn(async () => new Uint8Array([1, 2, 3])),
    loadRoster: vi.fn(async () => rosterOf('P-1')), saveDraft: vi.fn(async () => ({ draftId: 'draft-1' })), deleteAudio: vi.fn(async () => {}), ...over };
  return d as VoiceDeps & typeof d;
}
const call = (d: VoiceDeps) => createVoiceHandler(d)(new Request('https://x/voice-draft', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' }, body: JSON.stringify({ note: noteId }) }));
afterEach(() => vi.restoreAllMocks());
const failing = (e: Error) => ({ transcribe: vi.fn(async () => { throw e; }) });

describe('S-24 voice-draft function when transcription fails', () => {
  it('S-24 T1 a provider error answers 502 PROVIDER; the audio is NOT deleted and no draft is saved (nothing is sent)', async () => {
    const d = deps(failing(new Error('provider 500'))); const r = await call(d);
    expect(r.status).toBe(502); expect(await r.json()).toEqual({ code: 'PROVIDER' });
    expect(d.deleteAudio).not.toHaveBeenCalled(); expect(d.saveDraft).not.toHaveBeenCalled();
  });

  it('S-24 T2 a provider that never answers times out: 504 TIMEOUT, audio kept, no draft', async () => {
    const d = deps({ transcribe: vi.fn(() => new Promise<never>(() => {})) }, { timeoutMs: 25 }); const r = await call(d);
    expect(r.status).toBe(504); expect(await r.json()).toEqual({ code: 'TIMEOUT' });
    expect(d.deleteAudio).not.toHaveBeenCalled(); expect(d.saveDraft).not.toHaveBeenCalled();
  });

  it('S-24 T3 unclear audio (nothing recognised, prototype P-5) answers 422 NO_SPEECH; audio kept, no draft', async () => {
    const d = deps({ transcribe: vi.fn(async () => ({ text: '   ', language: 'en' })) }); const r = await call(d);
    expect(r.status).toBe(422); expect(await r.json()).toEqual({ code: 'NO_SPEECH' });
    expect(d.deleteAudio).not.toHaveBeenCalled(); expect(d.saveDraft).not.toHaveBeenCalled();
  });

  it('S-24 T4 N1 retry succeeds: the same note, called again after a failure, makes the draft once and only then deletes the audio', async () => {
    let n = 0; const d = deps({ transcribe: vi.fn(async () => { if (++n === 1) throw new Error('503'); return { text: GOOD, language: 'en' }; }) });
    expect((await call(d)).status).toBe(502); expect(d.deleteAudio).not.toHaveBeenCalled();
    const ok = await call(d); expect(ok.status).toBe(200);
    expect(d.saveDraft).toHaveBeenCalledTimes(1); expect(d.deleteAudio).toHaveBeenCalledTimes(1); expect(d.deleteAudio).toHaveBeenCalledWith(note.audioPath);
    const body = await ok.json() as { draftId: string; items: unknown[]; batch: string }; expect(body.draftId).toBe('draft-1'); expect(body.items).toHaveLength(4);
  });

  it('S-24 T5 N4 neither a failure nor a retry writes audio, transcript or child names to any log', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => {}));
    let n = 0; const d = deps({ transcribe: vi.fn(async () => { if (++n < 3) throw new Error(`failed on ${GOOD}`); return { text: GOOD, language: 'en' }; }) }, { timeoutMs: 25 });
    await call(d); await call(d); await call(d);
    expect(spies.flatMap(s => s.mock.calls)).toEqual([]);
  });

  it('S-24 T6 a failed attempt never leaks the transcript or audio path in the response body', async () => {
    const d = deps(failing(new Error(`provider said: ${GOOD}`))); const body = await (await call(d)).text();
    expect(body).not.toContain('Ria'); expect(body).not.toContain(note.audioPath); expect(body).not.toContain('pinch pots');
  });
});

describe('S-24 the app side of a failed draft', () => {
  const client = (invoke: VoiceClient['invoke']): VoiceClient => ({ batchAcademy: async () => 'a', rpc: async () => 'n', upload: async () => {}, invoke });
  it('S-24 T7 N1 a failed draft says the recording is kept; trying again with the SAME note id (no new recording) succeeds', async () => {
    const invoke = vi.fn().mockRejectedValueOnce(new Error('502')).mockResolvedValueOnce({ draftId: 'draft-1', transcript: GOOD, items: [], unassigned: '' });
    const c = client(invoke);
    await expect(requestVoiceDraft(noteId, c)).rejects.toThrow('The draft could not be made. Your recording is kept. Try again.');
    await expect(requestVoiceDraft(noteId, c)).resolves.toMatchObject({ draftId: 'draft-1' });
    expect(invoke.mock.calls.map(c => (c[1] as { note: string }).note)).toEqual([noteId, noteId]);
  });
});
