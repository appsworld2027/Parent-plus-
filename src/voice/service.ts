import { tooLongBy, tooManyLetters } from '../shared/noteLimit';
import { supabase } from '../auth/client';
import { loadStaffBatches } from '../staff/staffBatches';
import { assertNotificationPayload, buildNotificationPayload, type NotificationPayload } from '../contracts/notificationPayload';
import { shipped, type Words } from '../library';
import { childNamesOf, namesIn, ownNameOf, type Names } from '../shared/childNames';
import { noAnswer } from '../shared/noAnswer';
import { Left } from '../ui/v6/still';
import { asksForAnswer, sayOrdinary, unanswered, wordsToAsk } from '../shared/nameAnswers';
import { createDeliveryRecord, type UpdateDeliveryRecord } from '../contracts/updateDelivery';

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
    async batchAcademy(batchId) {
      const { data, error } = await client.from('batches').select('academy_id').eq('id', batchId).maybeSingle(); if (error) throw error;
      const own = (data as { academy_id?: string } | null)?.academy_id; if (own) return own; // owner and admin: the table read, as before
      // P121: a Coach gets no row from the table. Their academy comes from my_staff_academy, and the batch must be one of their
      // assigned batches (staff_batch_list); anything else is null (fail closed). create_voice_note still checks on the server.
      const staff = await client.rpc('my_staff_academy'); const academy = (staff.data as { id?: string }[] | null)?.[0]?.id;
      if (staff.error || !academy) return null;
      const mine = await loadStaffBatches(academy);
      return mine?.some(b => b.id === batchId) ? academy : null;
    },
    async rpc(name, args) { const { data, error } = await client.rpc(name, args); if (error) throw error; return data; },
    async upload(path, blob, mime) { const { error } = await client.storage.from('voice-notes').upload(path, blob, { contentType: mime, upsert: false }); if (error) throw error; },
    async invoke(fn, body) { const { data, error } = await client.functions.invoke(fn, { body }); if (error) throw error; return data as VoiceDraft; },
  };
}

// The five recording types the voice_notes table and private bucket accept (Firefox records audio/ogg). Browsers add codec parameters
// ('audio/ogg;codecs=opus') and use other spellings, so the type is normalised before anything is created; anything else is refused.
export const VOICE_MIMES = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg'] as const;
const MIME_ALIASES: Record<string, (typeof VOICE_MIMES)[number]> = { 'audio/x-m4a': 'audio/mp4', 'audio/m4a': 'audio/mp4', 'audio/aac': 'audio/mp4', 'audio/mp3': 'audio/mpeg', 'audio/x-mpeg': 'audio/mpeg', 'audio/x-wav': 'audio/wav', 'audio/wave': 'audio/wav', 'audio/vnd.wave': 'audio/wav', 'application/ogg': 'audio/ogg' };
export function normalizeVoiceMime(mime?: string | null): (typeof VOICE_MIMES)[number] | null {
  const base = (mime ?? '').split(';')[0].trim().toLowerCase();
  if ((VOICE_MIMES as readonly string[]).includes(base)) return base as (typeof VOICE_MIMES)[number];
  return MIME_ALIASES[base] ?? null;
}

export async function createAndUploadVoiceNote(batchId: string, audio: RecordedAudio, client: VoiceClient = defaultVoiceClient()): Promise<{ voiceNoteId: string }> {
  if (audio.seconds > MAX_VOICE_SECONDS) throw new Error(`Recordings can be at most ${MAX_VOICE_SECONDS} seconds.`);
  const mime = normalizeVoiceMime(audio.mime);
  if (!mime) throw new Error('This recording type is not supported. Record in the app or upload a webm, ogg, mp3, m4a or wav file.');
  let id: string; let academy: string;
  try {
    const found = await client.batchAcademy(batchId); if (!found) throw new Error('no academy'); academy = found;
    const made = await client.rpc('create_voice_note', { target_academy: academy, target_batch: batchId, target_session: null, seconds: Math.max(1, Math.ceil(audio.seconds)), note_mime: mime });
    if (typeof made !== 'string') throw new Error('no id'); id = made;
  } catch { throw new Error('The recording could not be saved. Try again.'); }
  try { await client.upload(`${academy}/${id}.audio`, audio.blob, mime); } // path rule of the voice_notes candidate
  catch { throw new Error('The recording could not be uploaded. Try again.'); }
  return { voiceNoteId: id };
}

// QA-DEF-1902: "Type instead" in the Speak flow. The typed text uses a voice note with nothing uploaded (create_voice_note needs a
// length and type; the note has no audio), then voice-draft splits {note, text} per child like a recording. The 1-hour orphan
// sweep removes a note whose draft was never made.
export async function createTypedVoiceNote(batchId: string, client: VoiceClient = defaultVoiceClient()): Promise<{ voiceNoteId: string }> {
  try {
    const academy = await client.batchAcademy(batchId); if (!academy) throw new Error('no academy');
    const made = await client.rpc('create_voice_note', { target_academy: academy, target_batch: batchId, target_session: null, seconds: 1, note_mime: 'audio/webm' });
    if (typeof made !== 'string') throw new Error('no id');
    return { voiceNoteId: made };
  } catch { throw new Error('The draft could not be made. Your text is kept. Try again.'); }
}
export function requestTypedDraft(voiceNoteId: string, text: string, client: VoiceClient = defaultVoiceClient()): Promise<VoiceDraft> {
  return invokeDraft({ note: voiceNoteId, text }, 'The draft could not be made. Your text is kept. Try again.', client);
}
export function requestVoiceDraft(voiceNoteId: string, client: VoiceClient = defaultVoiceClient()): Promise<VoiceDraft> {
  return invokeDraft({ note: voiceNoteId }, 'The draft could not be made. Your recording is kept. Try again.', client);
}
async function invokeDraft(body: Record<string, unknown>, message: string, client: VoiceClient): Promise<VoiceDraft> {
  try { return await client.invoke('voice-draft', body); }
  catch (e) {
    const failure = new Error(message) as Error & { late?: true };
    // The app gave up (network or time budget): the server may still save the draft, so the caller looks for it (P28 review of #332).
    const name = e && typeof e === 'object' && 'name' in e ? String((e as { name?: unknown }).name) : '';
    if (name === 'FunctionsFetchError' || name === 'AbortError' || name === 'TimeoutError') failure.late = true;
    throw failure;
  }
}

// ---- Review, approve, discard (W1-T7) -----------------------------------------------------------------------------
// assign: the tutor chose the child on the screen (the saved draft item still has none), so it is saved before anything is sent.
export type ReviewItem = { id: string; studentId: string | null; text: string; decision: 'approve' | 'skip' | null; assign?: boolean; scope?: 'student' | 'batch'; flag?: string | null };
export type PendingDraft = { draftId: string; noteId: string; academyId: string; batchId: string; createdAt: string; items: { id: string; studentId: string | null; text: string; nameUnclear: boolean; scope?: 'student' | 'batch'; flag?: string | null }[] };
export type ReviewClient = {
  rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error: unknown }>;
  pending(): Promise<PendingDraft[]>;
  // Best-effort content-free push after approval (the in-app update is the source of truth). Carries the batch id and the contract payload only.
  notify?(batchId: string, payload: NotificationPayload): Promise<void>;
  coachId?(): Promise<string | null>;
  /** A note that is saved already: its version, and whether it has gone to a family, or is kept for one that is not connected yet (null: that cannot be read). null: there is none. Throws when it cannot be read. */
  stored?(id: string): Promise<{ revision: number; gone: boolean | null } | null>;
};
export function defaultReviewClient(): ReviewClient {
  const client = supabase;
  if (!client) return { rpc: unavailable, pending: unavailable };
  return {
    async notify(batchId) { await client.functions.invoke('notify-batch', { body: { batch_id: batchId } }); }, // payload is fixed server-side and equal to the contract (tests/contracts-notification.test.ts)
    async coachId() { const { data } = await client.auth.getUser(); return data.user?.id ?? null; },
    rpc: async (name, args) => { const r = await (client.rpc(name, args) as any); return { data: r.data, error: r.error }; },
    async stored(id) {
      const [note, went] = await Promise.all([client.from('observations').select('revision').eq('id', id).maybeSingle(), client.from('parent_feedback_handoffs').select('id').eq('observation_id', id).neq('state', 'cancelled').limit(1)]);
      if (note.error) throw note.error; return note.data ? { revision: Number((note.data as { revision: number }).revision), gone: went.error ? null : (went.data ?? []).length > 0 } : null;
    },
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
// QA-DEF-2701: the draft made from one recording, if the server finished it (for example after the request was cut).
export async function draftForNote(noteId: string, client: ReviewClient = defaultReviewClient()): Promise<PendingDraft | null> {
  return (await loadPendingDrafts(client)).find(d => d.noteId === noteId) ?? null;
}
// P28 review of #332: the server path (auth, quota, audio, transcription, split, save) can outlast the 45 s client budget.
// Look for the draft a few times (default 3 looks, 15 s apart) before telling the tutor the recording is kept.
export async function awaitLateDraft(noteId: string, opts: { tries?: number; intervalMs?: number; find?: (id: string) => Promise<PendingDraft | null>; wait?: (ms: number) => Promise<void> } = {}): Promise<PendingDraft | null> {
  const { tries = 3, intervalMs = 15000, find = (id: string) => draftForNote(id), wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms)) } = opts;
  for (let i = 0; i < tries; i++) {
    if (i > 0) await wait(intervalMs);
    const found = await find(noteId).catch(() => null);
    if (found) return found;
  }
  return null;
}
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
/** A note for one family never names another child (src/shared/childNames.ts). Fail closed: reword or skip. Returns the refusal, which never says the name, or null. Used on screen as the coach types and again on approve. */
export const NAMES_ANOTHER_CHILD = shipped('review.names-another-child');
type Note = { studentId: string | null; text: string; scope?: string };
type Child = { id: string; name: string; left?: boolean };
const CALENDAR = /^(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?$|^(?:January|February|March|April|May|June|July|August|September|October|November|December)$/;
/** What a note may not say, and the words to ask the coach about (V6-R-27). In a group note also a capital in the middle of a sentence: speech-to-text may have misspelt a name or heard a nickname. `starts` and `own`: as for approveVoiceDraft. */
export function namesInNote(item: Note, kids: Child[], starts: string[] = [], own: string[] = []): Names {
  if (item.scope !== 'batch' && item.studentId) { const own = kids.find(k => k.id === item.studentId); return namesIn(item.text, childNamesOf(kids.filter(k => k.id !== item.studentId)), own && ownNameOf(own, kids)); }
  const found = namesIn(item.text, childNamesOf(kids)); if (found.certain) return found;
  const plain = starts.filter(Boolean).reduce((x, p) => x.replaceAll(`: ${p}`, `: ${p[0].toLowerCase()}${p.slice(1)}`), own.filter(Boolean).reduce((x, p) => x.replaceAll(p, p.toLowerCase()), item.text)), capitals = plain.match(/(?<=[a-z,;:]\s)(?!I\b)[A-Z][a-z]{2,}(?![\p{L}\p{M}])/gu) ?? [];
  return { certain: false, ask: [...found.ask, ...unanswered([...new Set(capitals.filter(w => !CALENDAR.test(w)))], found.ask)] };
}
/** `ordinary`: the words the coach said are no names. A screen that cannot ask gives none, and a look-alike is refused there. */
export function otherChildRefusal(item: Note, kids: Child[], t: Words = shipped, ordinary: string[] = []): string | null {
  if (item.scope === 'batch' || !item.studentId) return null;
  const found = namesInNote(item, kids);
  return found.certain || unanswered(found.ask, ordinary).length ? t('review.names-another-child') : null;
}
/** The server does not send it before the coach has answered for these words of the note `item`. */
const AGAIN_MS = 700;
export class NameUnanswered extends Error { constructor(message: string, readonly item: string, readonly words: string[], /** A note before this one is already with its family. */ readonly partly = false) { super(message); } }

// FB18-E (founder step 3): the feedback date is filled in with today and the coach may change it. Past days only.
const pad2 = (n: number) => String(n).padStart(2, '0');
export const feedbackDate = (now: Date = new Date()) => `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
export function feedbackDateProblem(date: string, now: Date = new Date()): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  if (!m || !d || d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return shipped('review.date-format');
  return date.trim() > feedbackDate(now) ? shipped('review.date-in-future') : null;
}
/** Today keeps the real time; an earlier day is stamped at midday that day. */
export const stampForDate = (date: string, now: Date = new Date()) => date === feedbackDate(now) ? now.toISOString() : new Date(`${date}T12:00:00`).toISOString();
/** A child of the class. `paused` in it today: a note about them stays theirs, a whole-class note does not go to them. */
export type ClassKid = { id: string; name: string; paused?: boolean };
/** Why these notes may not be sent, or null. Run before anything is written, here and by a caller sending several drafts.
 *  `everyone`, `starts`, `own` and `t` as for approveVoiceDraft. */
export function approvalProblem(items: ReviewItem[], kids: ClassKid[] = [], { everyone, starts, own, t = shipped, ordinary }: { everyone?: { id: string; name: string; left?: boolean }[]; starts?: string[]; own?: string[]; t?: Words; ordinary?: Record<string, string[]> } = {}): string | null {
  if (items.some(i => !i.decision)) return t('review.decide-every-note');
  const approve = items.filter(i => i.decision === 'approve');
  if (!approve.length) return t('review.nothing-to-send'); // S-20 N1: nothing approved closes nothing
  if (approve.some(i => isSafetyFlag(i.flag))) return t('review.safety-stays-with-you');
  const over = Math.max(...approve.map(i => tooManyLetters(i.text))); if (over) return t('review.too-long', tooLongBy(over)); // the server would not finish its check
  const groups = approve.filter(i => i.scope === 'batch');
  if (groups.length && !kids.some(k => !k.paused)) return t('review.nobody-in-class');
  const others: { id: string; name: string; left?: boolean }[] = everyone ?? kids;
  // Fail closed: a look-alike goes only with the coach's answer. A screen that cannot ask gives no `ordinary`, and refuses.
  const open = (i: ReviewItem) => { const found = namesInNote(i, others, starts, own); return found.certain ? 'named' : unanswered(found.ask, ordinary?.[i.id] ?? []).length ? (ordinary ? 'ask' : 'named') : null; };
  if (groups.some(i => open(i) === 'named')) return t('review.group-names-a-child');
  if (approve.some(i => i.scope !== 'batch' && !i.studentId)) return t('review.choose-who-first');
  for (const i of approve.filter(x => x.scope !== 'batch')) {
    if (open(i) === 'named') return t('review.names-another-child');
  }
  if (approve.some(i => open(i) === 'ask')) return t('names.answer-first');
  if (approve.some(i => !i.text.trim())) return t('review.note-is-empty');
  return null;
}
/** `draftId` null: words written in the feedback form, so there is no voice draft to close. `starts`: the form's own field values that follow a label ("Next: Practise…"); each begins a phrase, so its capital is not read as a name. `own`: the sentences the app itself offered and the coach left as they are ("Try at home: Read two Hindi signs."): only a name the academy has is looked for in them, as the database does (QA-DEF-15020).
 *  `everyone`: all children of the academy; a note may name none of the others, whichever class they are in. */
/** By note: the version the server saved for a coach who left before it was sent. Corrected words are saved over that version (P306, #894). */
const leftAt = new Map<string, number>();
/** Other words were approved first under this number. 'went': they have gone, so these do not go under it. 'unknown': nobody can say now, so nothing is claimed and nothing goes (QA-DEF-14953). */
export class FirstMessage extends Error { constructor(message: string, readonly how: 'went' | 'unknown', /** The note it is about. */ readonly item = '') { super(message); } }
/** Saved once more with a space behind it, a note has a new version: a first request to send it that is still on its way asks for the old version and is refused. false: that is not certain. */
export const stopFirst = async (n: { academy: string; batch: string; id: string; revision: number; text: string; child: boolean; to: string[]; /** The words the coach said are no names, said once more. */ ordinary: string[] }, client: ReviewClient): Promise<boolean> =>
  sayOrdinary(client, n.child ? n.to[0] : n.academy, `${n.text} `, n.ordinary).then(() => client.rpc('save_observation', { target_academy: n.academy, target_observation: n.id, expected_revision: n.revision, target_batch: n.batch, target_session: null, audience_kind: n.child ? 'student' : 'batch', recipient_ids: n.to, note_text: `${n.text} `, desired_status: 'recorded' })).then(r => !r.error, () => false);
/** After this failure something may be with a family, or is: nobody may say that nothing is sent (QA-DEF-14912). */
const perhaps = new WeakSet<object>(); export const mayHaveGone = (e: unknown): boolean => e instanceof FirstMessage || (typeof e === 'object' && !!e && perhaps.has(e));
const isChanged = (e: unknown): boolean => /^Observation changed/.test(String((e as { message?: unknown } | null)?.message ?? ''));
export async function approveVoiceDraft(a: { academy: string; batch: string; draftId: string | null; items: ReviewItem[]; batchStudents?: ClassKid[]; everyone?: { id: string; name: string; left?: boolean }[]; starts?: string[]; own?: string[]; /** Save the approved words for the academy's owner and stop: nothing is queued to a family and nobody is told. */ saveOnly?: boolean; /** With `saveOnly`: after each note is saved and before the draft is closed. */ saved?: (id: string) => Promise<void>; coachId?: string; now?: string; /** The screen's own words for a refusal. */ t?: Words; /** By item: the words the coach said are no names, for exactly its text. Left out by a screen that cannot ask. */ ordinary?: Record<string, string[]>; /** Is the coach still there? Nothing goes that had not begun to: once one note has gone (to a family, or with `saveOnly` to the owner), the rest follows. */ still?: () => boolean }, client: ReviewClient = defaultReviewClient()): Promise<{ approved: string[]; skipped: string[]; deliveries: UpdateDeliveryRecord[] }> {
  const t = a.t ?? shipped, problem = approvalProblem(a.items, a.batchStudents, a);
  if (problem) throw new Error(problem);
  const approve = a.items.filter(i => i.decision === 'approve'); const skip = a.items.filter(i => i.decision === 'skip');
  const kids = a.batchStudents ?? [];
  for (const i of approve.filter(x => x.assign && x.scope !== 'batch')) {
    try { const r = await client.rpc('assign_voice_draft_item', { target_item: i.id, target_student: i.studentId }); if (r.error) throw new Error('x'); }
    catch { throw new Error(t('review.not-assigned')); }
  }
  let sent = 0, begun = false; const stay = () => { if (!begun && a.still && !a.still()) throw new Left(); };
  const deliveries: UpdateDeliveryRecord[] = [];
  const stamp = a.now ?? new Date().toISOString();
  // One academy per tutor (founder decision, 3-4 Dec 2026), so the academy id stands in for the coach when the session user is unknown.
  const coach = a.coachId ?? (await client.coachId?.().catch(() => null)) ?? a.academy;
  const partial = (fallback: string) => new Error(sent > 0 ? t('review.partly-sent') : fallback);
  for (const i of approve) {
    const note = i.text.trim(); const batchNote = i.scope === 'batch'; const who = batchNote ? kids.filter(k => !k.paused).map(k => k.id) : [i.studentId];
    let revision: number;
    // What the database knows and this screen does not: a child outside an invited coach's classes.
    const refused = async (e: unknown, otherwise: string) => {
      if (e instanceof Left) return e;
      // A note before this one may already be with its family: that is said first.
      const told = (line: string) => (sent > 0 ? `${t('review.partly-sent')} ${line}` : line);
      const how = e instanceof FirstMessage ? e.how : /^Review retry changed/.test(String((e as { message?: unknown } | null)?.message ?? '')) ? 'went' as const : null;
      if (how) { const line = t(how === 'went' ? 'review.words-went' : 'review.first-unknown'); return new FirstMessage(approve.length < 2 ? line : batchNote ? t('review.message-to-group', { line }) : t('review.message-about', { student: kids.find(k => k.id === i.studentId)?.name ?? '', line }), how, i.id); }
      if (asksForAnswer(e)) { const words = await wordsToAsk(client, { batch: a.batch, student: batchNote ? null : i.studentId }, note); return !words.length ? new Error(told(t('names.unclear'))) : a.ordinary ? new NameUnanswered(told(t('names.answer-first')), i.id, words, sent > 0) : new Error(told(t('names.looks-like', { word: words[0] }))); }
      if (/^(This note names another child|A message to a class cannot name a child)/.test(String((e as { message?: unknown } | null)?.message ?? ''))) return new Error(told(t(batchNote ? 'review.group-names-a-child' : 'review.names-another-child')));
      return partial(otherwise);
    };
    try {
      await sayOrdinary(client, batchNote ? a.academy : i.studentId!, note, a.ordinary?.[i.id] ?? []); stay();
      const save = (over: number) => client.rpc('save_observation', { target_academy: a.academy, target_observation: i.id, expected_revision: over, target_batch: a.batch, target_session: null, audience_kind: batchNote ? 'batch' : 'student', recipient_ids: who, note_text: note, desired_status: 'recorded' });
      let saved = await save(leftAt.get(i.id) ?? 0);
      // Other words are saved under this number, and this memory does not know them: the app was closed in between, or sending was refused or got no answer. Unless they have gone, the new words take their place (P306, P308 on #894).
      if (isChanged(saved.error)) { const there = await client.stored?.(i.id).catch(() => null); if (!there || there.gone !== false) throw new FirstMessage('', there?.gone ? 'went' : 'unknown'); stay(); saved = await save(there.revision); }
      const v = (Array.isArray(saved.data) ? saved.data[0] : saved.data) as { id?: string; revision?: number; status?: string } | null;
      if (saved.error) throw saved.error; if (!v || v.id !== i.id || v.status !== 'recorded' || !Number.isInteger(v.revision)) throw new Error('not confirmed');
      revision = v.revision as number;
    } catch (e) { const why = await refused(e, t('review.notes-not-saved')); if (sent) perhaps.add(why); throw why; }
    try { stay(); } catch (e) { leftAt.set(i.id, revision); throw e; } leftAt.delete(i.id);
    if (a.saveOnly) { begun = true; try { await a.saved?.(i.id); } catch (e) { throw new Error(t(noAnswer(e) ? 'review.owner-not-known' : 'review.not-for-owner')); } continue; }
    try {
      const ask = async () => { const q = await client.rpc('queue_parent_feedback', { target_academy: a.academy, target_observation: i.id, expected_revision: revision, target_request: i.id, selected_students: who, selected_media: [] }); if (q.error) throw q.error; return q; };
      // No answer is no "no". The same request under its number is asked once more: the server answers what it already did and sends nothing twice.
      const queued = await ask().catch(async e => { if (!noAnswer(e)) throw e; await new Promise(r => setTimeout(r, AGAIN_MS)); if (!begun && a.still && !a.still()) throw e; return ask(); });
      if (!Array.isArray(queued.data) || queued.data.length !== who.length) throw new Error('not confirmed');
    } catch (e) { const why = await refused(e, t(noAnswer(e) ? 'review.not-known' : 'review.not-sent')); if (sent || noAnswer(e)) perhaps.add(why); throw why; }
    sent += 1; begun = true;
    // Identifiers and timestamps only; the note text never enters the record (contract rule).
    for (const child of who as string[]) deliveries.push(createDeliveryRecord({ id: `${i.id}:${child}`, updateId: i.id, childId: child, coachId: coach, kind: 'feedback' }, stamp));
  }
  const approved = approve.map(i => i.id); const skipped = skip.map(i => i.id);
  if (a.draftId) try {
    const done = await client.rpc('finish_voice_draft', { target_draft: a.draftId, approved_items: approved, skipped_items: skipped });
    if (done.error) throw new Error('x');
  } catch { const why = new Error(t(a.saveOnly ? 'review.owner-draft-not-closed' : 'review.draft-not-closed')); if (!a.saveOnly) perhaps.add(why); throw why; }
  if (sent > 0 && client.notify) {
    // Content-free by construction: the contract payload is the only thing a push may be, and it is checked before use.
    const payload = buildNotificationPayload(); assertNotificationPayload(payload);
    // Not waited for: the update is already with the families, so the coach is told now (QA-DEF-13553). A missed push is not a failure.
    try { void client.notify(a.batch, payload).catch(() => undefined); } catch { /* as above */ }
  }
  return { approved, skipped, deliveries };
}

export async function discardVoiceNote(noteId: string, client: ReviewClient = defaultReviewClient(), t: Words = shipped): Promise<void> {
  try { const r = await client.rpc('discard_voice_note', { target_note: noteId }); if (r.error) throw new Error('x'); }
  catch { throw new Error(t('review.not-discarded')); }
  // QA-DEF-6324: no "sweep now" call. voice-retention accepts only the cron secret or the service key, so the hourly sweep removes the queued blob (worst case about an hour, inside the 24-hour promise).
}
