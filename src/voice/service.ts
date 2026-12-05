import { supabase } from '../auth/client';

export const MAX_VOICE_SECONDS = 180;
export type RecordedAudio = { blob: Blob; seconds: number; mime: string };
export type VoiceDraft = { draftId: string; transcript: string; items: { studentId: string | null; text: string; flag?: string }[]; unassigned: string; batch?: string; flags?: string[] };
// Safety categories are coach-only: never part of a parent update. Wording categories (ranking, label-word) only warn the tutor.
export const SAFETY_FLAGS = ['injury', 'distress', 'harm', 'disclosure'];
export const isSafetyFlag = (flag?: string | null): boolean => !!flag && SAFETY_FLAGS.includes(flag);

// Injectable so the flow works and is testable before the backend tables and function are merged.
export type VoiceClient = {
  batchAcademy(batchId: string): Promise<string | null>;
  rpc(name: string, args: Record<string, unknown>): Promise<unknown>;
  upload(path: string, blob: Blob, mime: string): Promise<void>;
  invoke(fn: string, body: Record<string, unknown>): Promise<VoiceDraft>;
};

const unavailable = async (): Promise<never> => { throw new Error('Client unavailable'); };
export function defaultVoiceClient(): VoiceClient {
  const client = supabase;
  if (!client) return { batchAcademy: unavailable, rpc: unavailable, upload: unavailable, invoke: unavailable };
  return {
    async batchAcademy(batchId) { const { data, error } = await client.from('batches').select('academy_id').eq('id', batchId).maybeSingle(); if (error) throw error; return (data as { academy_id?: string } | null)?.academy_id ?? null; },
    async rpc(name, args) { const { data, error } = await client.rpc(name, args); if (error) throw error; return data; },
    async upload(path, blob, mime) { const { error } = await client.storage.from('voice-notes').upload(path, blob, { contentType: mime, upsert: false }); if (error) throw error; },
    async invoke(fn, body) { const { data, error } = await client.functions.invoke(fn, { body }); if (error) throw error; return data as VoiceDraft; },
  };
}

export async function createAndUploadVoiceNote(batchId: string, audio: RecordedAudio, client: VoiceClient = defaultVoiceClient()): Promise<{ voiceNoteId: string }> {
  if (audio.seconds > MAX_VOICE_SECONDS) throw new Error(`Recordings can be at most ${MAX_VOICE_SECONDS} seconds.`);
  let id: string; let academy: string;
  try {
    const found = await client.batchAcademy(batchId); if (!found) throw new Error('no academy'); academy = found;
    const made = await client.rpc('create_voice_note', { target_academy: academy, target_batch: batchId, target_session: null, seconds: Math.max(1, Math.ceil(audio.seconds)), note_mime: audio.mime });
    if (typeof made !== 'string') throw new Error('no id'); id = made;
  } catch { throw new Error('The recording could not be saved. Try again.'); }
  try { await client.upload(`${academy}/${id}.audio`, audio.blob, audio.mime); } // path rule of the voice_notes candidate
  catch { throw new Error('The recording could not be uploaded. Try again.'); }
  return { voiceNoteId: id };
}

export async function requestVoiceDraft(voiceNoteId: string, client: VoiceClient = defaultVoiceClient()): Promise<VoiceDraft> {
  try { return await client.invoke('voice-draft', { note: voiceNoteId }); }
  catch { throw new Error('The draft could not be made. Your recording is kept. Try again.'); }
}

// ---- Review, approve, discard (W1-T7) -----------------------------------------------------------------------------
// assign: the tutor chose the child on the screen (the saved draft item still has none), so it is saved before anything is sent.
export type ReviewItem = { id: string; studentId: string | null; text: string; decision: 'approve' | 'skip' | null; assign?: boolean; scope?: 'student' | 'batch'; flag?: string | null };
export type PendingDraft = { draftId: string; noteId: string; academyId: string; batchId: string; createdAt: string; items: { id: string; studentId: string | null; text: string; nameUnclear: boolean; scope?: 'student' | 'batch'; flag?: string | null }[] };
export type ReviewClient = {
  rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error: unknown }>;
  pending(): Promise<PendingDraft[]>;
};
export function defaultReviewClient(): ReviewClient {
  const client = supabase;
  if (!client) return { rpc: unavailable, pending: unavailable };
  return {
    rpc: async (name, args) => { const r = await (client.rpc(name, args) as any); return { data: r.data, error: r.error }; },
    async pending() {
      const { data, error } = await client.from('voice_drafts')
        .select('id,created_at,academy_id,voice_note_id,voice_notes(batch_id),voice_draft_items(id,student_id,name_unclear,text,status,scope,flag_category)')
        .eq('status', 'draft').order('created_at', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as any[]).map(d => ({
        draftId: d.id, noteId: d.voice_note_id, academyId: d.academy_id, createdAt: d.created_at, batchId: (Array.isArray(d.voice_notes) ? d.voice_notes[0] : d.voice_notes)?.batch_id ?? '',
        items: ((d.voice_draft_items ?? []) as any[]).filter(i => i.status === 'pending').map(i => ({ id: i.id, studentId: i.student_id, text: i.text, nameUnclear: !!i.name_unclear, scope: i.scope === 'batch' ? 'batch' as const : 'student' as const, flag: i.flag_category ?? null })),
      }));
    },
  };
}

export async function loadPendingDrafts(client: ReviewClient = defaultReviewClient()): Promise<PendingDraft[]> {
  try { return await client.pending(); } catch { return []; }
}

// Row for Needs you / wrap-up. Counts only: never child text, so it is safe on a lock screen or shared device.
export function voiceDraftsNeedsYou(drafts: PendingDraft[]): { count: number; title: string; action: string } | null {
  if (!drafts.length) return null;
  const safety = voiceSafetyGlance(drafts);
  return { count: drafts.length, title: `${drafts.length} voice note ${drafts.length === 1 ? 'draft' : 'drafts'} to review${safety ? `, ${safety.count} safety ${safety.count === 1 ? 'note' : 'notes'} for you` : ''}`, action: 'Review and send to parents' };
}

// Safety glance for the coach: how many drafted notes carry a safety flag. Counts only; never child text or category.
// The tutor decides the follow-up; these notes are never sent to parents (finish_voice_draft refuses them).
export function voiceSafetyGlance(drafts: PendingDraft[]): { count: number; title: string; action: string } | null {
  const count = drafts.reduce((n, d) => n + d.items.filter(i => isSafetyFlag(i.flag)).length, 0);
  if (!count) return null;
  return { count, title: `${count} safety ${count === 1 ? 'note' : 'notes'} from a voice note`, action: 'Open and follow up yourself' };
}

// Each approved child gets one recorded note with only that child as recipient (observation id = request id = draft item id, so a retry
// or a second tap repeats the same call and cannot create a second note or handoff), then the draft is closed. Nothing leaves the app.
export async function approveVoiceDraft(a: { academy: string; batch: string; draftId: string; items: ReviewItem[]; batchStudents?: { id: string; name: string }[] }, client: ReviewClient = defaultReviewClient()): Promise<{ approved: string[]; skipped: string[] }> {
  if (a.items.some(i => !i.decision)) throw new Error('Approve or skip every note first.');
  const approve = a.items.filter(i => i.decision === 'approve'); const skip = a.items.filter(i => i.decision === 'skip');
  if (approve.some(i => isSafetyFlag(i.flag))) throw new Error('A safety note is never sent to parents. Skip it and follow up yourself.');
  const groups = approve.filter(i => i.scope === 'batch'); const kids = a.batchStudents ?? [];
  if (groups.length && !kids.length) throw new Error('No children are enrolled in this class, so there is no one to send the group note to.');
  const named = (t: string) => kids.some(k => [k.name, k.name.trim().split(/\s+/)[0]].some(n => n && new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}\\p{N}])`, 'iu').test(t)));
  // Fail closed: a capitalised word in the middle of a group note may be a misspelt or nickname child name (speech-to-text), so the tutor rewords it.
  const nameLike = (t: string) => /(?<=[a-z,;:]\s)(?!I\b)[A-Z][a-z]{2,}/.test(t);
  if (groups.some(i => named(i.text) || nameLike(i.text))) throw new Error('A group note goes to every family, so it cannot name a child. Remove any name (even a nickname) or skip it.');
  if (approve.some(i => i.scope !== 'batch' && !i.studentId)) throw new Error('Choose a child for every note you approve, or skip it.');
  if (approve.some(i => !i.text.trim())) throw new Error('A note cannot be empty. Write something or skip it.');
  for (const i of approve.filter(x => x.assign && x.scope !== 'batch')) {
    try { const r = await client.rpc('assign_voice_draft_item', { target_item: i.id, target_student: i.studentId }); if (r.error) throw new Error('x'); }
    catch { throw new Error('Could not assign a note to that child. Nothing was sent to parents. Try again.'); }
  }
  let sent = 0;
  const partial = (fallback: string) => new Error(sent > 0 ? 'Some notes were already sent to parents. Tap send again to finish; nothing is sent twice.' : fallback);
  for (const i of approve) {
    const note = i.text.trim(); const batchNote = i.scope === 'batch'; const who = batchNote ? kids.map(k => k.id) : [i.studentId];
    let revision: number;
    try {
      const saved = await client.rpc('save_observation', { target_academy: a.academy, target_observation: i.id, expected_revision: 0, target_batch: a.batch, target_session: null, audience_kind: batchNote ? 'batch' : 'student', recipient_ids: who, note_text: note, desired_status: 'recorded' });
      const v = (Array.isArray(saved.data) ? saved.data[0] : saved.data) as { id?: string; revision?: number; status?: string } | null;
      if (saved.error || !v || v.id !== i.id || v.status !== 'recorded' || !Number.isInteger(v.revision)) throw new Error('not confirmed');
      revision = v.revision as number;
    } catch { throw partial('Could not save the notes. Nothing was sent to parents. Try again.'); }
    try {
      const queued = await client.rpc('queue_parent_feedback', { target_academy: a.academy, target_observation: i.id, expected_revision: revision, target_request: i.id, selected_students: who, selected_media: [] });
      if (queued.error || !Array.isArray(queued.data) || queued.data.length !== who.length) throw new Error('not confirmed');
    } catch { throw partial('Could not send to parents. Try again.'); }
    sent += 1;
  }
  const approved = approve.map(i => i.id); const skipped = skip.map(i => i.id);
  try {
    const done = await client.rpc('finish_voice_draft', { target_draft: a.draftId, approved_items: approved, skipped_items: skipped });
    if (done.error) throw new Error('x');
  } catch { throw new Error('Sent to parents, but the draft could not be closed. Tap send again; nothing is sent twice.'); }
  return { approved, skipped };
}

export async function discardVoiceNote(noteId: string, client: ReviewClient = defaultReviewClient()): Promise<void> {
  try { const r = await client.rpc('discard_voice_note', { target_note: noteId }); if (r.error) throw new Error('x'); }
  catch { throw new Error('Could not discard the recording. Try again.'); }
}
