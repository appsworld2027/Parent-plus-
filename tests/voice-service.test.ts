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

import { normalizeVoiceMime } from '../src/voice/service';
describe('G2 fix 5: recording types, including Firefox audio/ogg', () => {
  it('VM-01 strips codec parameters and maps browser spellings to the five allowed types', () => {
    expect(normalizeVoiceMime('audio/ogg;codecs=opus')).toBe('audio/ogg');
    expect(normalizeVoiceMime('AUDIO/WEBM; codecs=opus')).toBe('audio/webm');
    expect(normalizeVoiceMime('audio/x-m4a')).toBe('audio/mp4');
    expect(normalizeVoiceMime('audio/mp3')).toBe('audio/mpeg');
    expect(normalizeVoiceMime('audio/x-wav')).toBe('audio/wav');
    expect(normalizeVoiceMime('audio/mpeg')).toBe('audio/mpeg');
  });
  it('VM-02 an unknown or empty type is refused (null), not guessed', () => {
    expect(normalizeVoiceMime('video/mp4')).toBeNull(); expect(normalizeVoiceMime('')).toBeNull(); expect(normalizeVoiceMime(undefined)).toBeNull();
  });
  it('VM-03 a Firefox ogg recording is saved and uploaded as audio/ogg', async () => {
    const c = client();
    await createAndUploadVoiceNote('b1', { blob: new Blob(['x'], { type: 'audio/ogg;codecs=opus' }), seconds: 5, mime: 'audio/ogg;codecs=opus' }, c);
    expect(c.rpc).toHaveBeenCalledWith('create_voice_note', expect.objectContaining({ note_mime: 'audio/ogg' }));
    expect(c.upload).toHaveBeenCalledWith('ac1/vn1.audio', expect.anything(), 'audio/ogg');
  });
  it('VM-04 an unsupported type fails with a plain message before anything is created', async () => {
    const c = client();
    await expect(createAndUploadVoiceNote('b1', { blob: new Blob(['x']), seconds: 5, mime: 'video/x-flv' }, c)).rejects.toThrow(/not supported/);
    expect(c.rpc).not.toHaveBeenCalled(); expect(c.batchAcademy).not.toHaveBeenCalled();
  });
});
