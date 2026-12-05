import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { createAndUploadVoiceNote, requestVoiceDraft, type VoiceClient } from '../src/voice/service';

const audio = { blob: new Blob(['x'], { type: 'audio/webm' }), seconds: 12, mime: 'audio/webm' };
const client = (over: Partial<VoiceClient> = {}): VoiceClient => ({
  batchAcademy: vi.fn(async () => 'ac1'),
  rpc: vi.fn(async () => 'vn1'),
  upload: vi.fn(async () => {}),
  invoke: vi.fn(async () => ({ draftId: 'd1', transcript: 'hi', items: [], unassigned: '' })),
  ...over,
});
describe('voice service', () => {
  it('creates the note then uploads to the returned path', async () => {
    const c = client();
    expect(await createAndUploadVoiceNote('b1', audio, c)).toEqual({ voiceNoteId: 'vn1' });
    expect(c.batchAcademy).toHaveBeenCalledWith('b1');
    expect(c.rpc).toHaveBeenCalledWith('create_voice_note', { target_academy: 'ac1', target_batch: 'b1', target_session: null, seconds: 12, note_mime: 'audio/webm' });
    expect(c.upload).toHaveBeenCalledWith('ac1/vn1.audio', audio.blob, 'audio/webm');
  });
  it('rejects over 180 seconds without calling the backend', async () => {
    const c = client();
    await expect(createAndUploadVoiceNote('b1', { ...audio, seconds: 181 }, c)).rejects.toThrow(/180/);
    expect(c.rpc).not.toHaveBeenCalled();
  });
  it('upload failure surfaces a plain message', async () => {
    const c = client({ upload: vi.fn(async () => { throw new Error('boom'); }) });
    await expect(createAndUploadVoiceNote('b1', audio, c)).rejects.toThrow('The recording could not be uploaded. Try again.');
  });
  it('rpc failure surfaces a plain message', async () => {
    const c = client({ rpc: vi.fn(async () => { throw new Error('x'); }) });
    await expect(createAndUploadVoiceNote('b1', audio, c)).rejects.toThrow('The recording could not be saved. Try again.');
  });
  it('a batch with no academy gives the saved-message error and creates nothing', async () => {
    const c = client({ batchAcademy: vi.fn(async () => null) });
    await expect(createAndUploadVoiceNote('b1', audio, c)).rejects.toThrow('The recording could not be saved. Try again.');
    expect(c.rpc).not.toHaveBeenCalled();
  });
  it('rounds seconds up to a whole number', async () => {
    const c = client();
    await createAndUploadVoiceNote('b1', { ...audio, seconds: 11.2 }, c);
    expect(c.rpc).toHaveBeenCalledWith('create_voice_note', expect.objectContaining({ seconds: 12 }));
  });
  it('an unreadable length (0 seconds, e.g. an uploaded file) is sent as 1 second so the database accepts it', async () => {
    const c = client();
    await createAndUploadVoiceNote('b1', { ...audio, seconds: 0 }, c);
    expect(c.rpc).toHaveBeenCalledWith('create_voice_note', expect.objectContaining({ seconds: 1 }));
  });
  it('requests a draft via the voice-draft function', async () => {
    const c = client();
    expect((await requestVoiceDraft('vn1', c)).draftId).toBe('d1');
    expect(c.invoke).toHaveBeenCalledWith('voice-draft', { note: 'vn1' });
  });
  it('draft failure gives a plain message', async () => {
    const c = client({ invoke: vi.fn(async () => { throw new Error('x'); }) });
    await expect(requestVoiceDraft('vn1', c)).rejects.toThrow('The draft could not be made. Your recording is kept. Try again.');
  });
  it('unavailable default client fails closed', async () => {
    await expect(requestVoiceDraft('vn1')).rejects.toThrow();
  });
});
