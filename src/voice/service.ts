import { supabase } from '../auth/client';

export const MAX_VOICE_SECONDS = 180;
export type RecordedAudio = { blob: Blob; seconds: number; mime: string };
export type VoiceDraft = { draftId: string; transcript: string; items: { studentId: string | null; text: string }[]; unassigned: string };

// Injectable so the flow works and is testable before the backend tables and function are merged.
export type VoiceClient = {
  rpc(name: string, args: Record<string, unknown>): Promise<{ id: string; path: string }>;
  upload(path: string, blob: Blob, mime: string): Promise<void>;
  invoke(fn: string, body: Record<string, unknown>): Promise<VoiceDraft>;
};

const unavailable = async (): Promise<never> => { throw new Error('Client unavailable'); };
export function defaultVoiceClient(): VoiceClient {
  const client = supabase;
  if (!client) return { rpc: unavailable, upload: unavailable, invoke: unavailable };
  return {
    async rpc(name, args) { const { data, error } = await client.rpc(name, args); if (error) throw error; return data as { id: string; path: string }; },
    async upload(path, blob, mime) { const { error } = await client.storage.from('voice-notes').upload(path, blob, { contentType: mime, upsert: false }); if (error) throw error; },
    async invoke(fn, body) { const { data, error } = await client.functions.invoke(fn, { body }); if (error) throw error; return data as VoiceDraft; },
  };
}

export async function createAndUploadVoiceNote(batchId: string, audio: RecordedAudio, client: VoiceClient = defaultVoiceClient()): Promise<{ voiceNoteId: string }> {
  if (audio.seconds > MAX_VOICE_SECONDS) throw new Error(`Recordings can be at most ${MAX_VOICE_SECONDS} seconds.`);
  let note: { id: string; path: string };
  try { note = await client.rpc('create_voice_note', { p_batch: batchId, p_seconds: Math.ceil(audio.seconds), p_mime: audio.mime }); }
  catch { throw new Error('The recording could not be saved. Try again.'); }
  try { await client.upload(note.path, audio.blob, audio.mime); }
  catch { throw new Error('The recording could not be uploaded. Try again.'); }
  return { voiceNoteId: note.id };
}

export async function requestVoiceDraft(voiceNoteId: string, client: VoiceClient = defaultVoiceClient()): Promise<VoiceDraft> {
  try { return await client.invoke('voice-draft', { voiceNoteId }); }
  catch { throw new Error('The draft could not be made. Your recording is kept. Try again.'); }
}
