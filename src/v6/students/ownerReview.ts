// A message an invited coach approved, on its way to the academy's owner, who alone may send it (supabase/candidates/202612231920_v6_owner_review.sql).
import { buildNotificationPayload } from '../../contracts/notificationPayload';
import { childNamesOf, namesIn, type Names } from '../../shared/childNames';
import { asksForAnswer, sayOrdinary, unanswered, wordsToAsk } from '../../shared/nameAnswers';
import { NotRead } from '../../shared/noAnswer';
import { Left, always } from '../../ui/v6/still';
import { NameUnanswered, defaultReviewClient, namesInNote, type ReviewClient } from '../../voice/service';

export type Kid = { id: string; name: string; /** Left the academy: a name to keep out, nobody to send to. */ left?: boolean };
export type SavedNote = { id: string; batch: string; text: string; revision: number; /** false: the whole group. */ oneChild: boolean; kids: string[]; coach: string };
const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '');
/** The marker is not on this server yet. */
const missing = (e: unknown) => ['PGRST202', '42883'].includes(codeOf(e));
const call = async (rc: ReviewClient, name: string, args: Record<string, unknown>) => { const r = await rc.rpc(name, args); if (r.error) throw r.error; return r.data; };
const list = async (rc: ReviewClient, name: string, academy: string): Promise<SavedNote[]> => {
  let data: unknown; try { data = await call(rc, name, { target_academy: academy }); } catch (e) { if (missing(e)) return []; throw e; }
  return ((data ?? []) as { id: string; batch_id: string; note: string; revision?: number; audience: string; student_ids: string[] | null; coach_name?: string | null }[])
    .map(n => ({ id: n.id, batch: n.batch_id, text: n.note, revision: n.revision ?? 0, oneChild: n.audience === 'student', kids: n.student_ids ?? [], coach: n.coach_name ?? '' }));
};
/** For the owner: messages waiting for them, oldest first. Staff feedback from before the marker is not one. Throws when it cannot be read. */
export const savedForOwner = (academy: string, rc: ReviewClient = defaultReviewClient()) => list(rc, 'v6_waiting_for_owner', academy);
/** For the coach who wrote them: messages the owner did not send. */
export const returnedToMe = (academy: string, rc: ReviewClient = defaultReviewClient()) => list(rc, 'v6_given_back', academy);
/** true: the owner sees it waiting. false: it is saved, but the owner is not shown it (this server cannot, or they gave it back before: QA-DEF-14955), so the coach has to tell them. */
export async function askOwner(id: string, rc: ReviewClient = defaultReviewClient(), academy = ''): Promise<boolean> { try { await call(rc, 'v6_ask_owner', { target_observation: id }); if (!academy) return true; const back = await returnedToMe(academy, rc).catch(() => { throw new NotRead(); }); return !back.some(n => n.id === id); } catch (e) { if (missing(e)) return false; /* asked before, and the owner has answered since */ if (codeOf(e) === 'P0409') return true; throw e; } }
export const giveBack = async (id: string, rc: ReviewClient = defaultReviewClient()): Promise<void> => { await call(rc, 'v6_give_back', { target_observation: id }); };
export const giveBackSeen = async (id: string, rc: ReviewClient = defaultReviewClient()): Promise<void> => { await call(rc, 'v6_give_back_seen', { target_observation: id }); };

/** Why a saved message may not go out as it is: it names a child it is not about (V6-R-26); and the words to ask the owner about: the coach who wrote it answered for themselves only (V6-R-27). */
export const namesInSaved = (n: SavedNote, everyone: Kid[]): Names => (n.oneChild ? namesInNote({ studentId: n.kids[0] ?? null, text: n.text }, everyone) : namesIn(n.text, childNamesOf(everyone)));
/** Called by the owner's "Approve and send" with the words on the screen. The saved note itself is queued, at the revision that was read: words changed since then are refused by the server. */
/** `paused`: children who are paused in that class today; a whole-class note leaves their families out. Answers whose families it went to. */
export async function sendSaved(academy: string, n: SavedNote, everyone: Kid[], rc: ReviewClient = defaultReviewClient(), paused: string[] = [], ordinary: string[] = [], still = always): Promise<string[]> {
  const found = namesInSaved(n, everyone), to = n.oneChild ? n.kids : n.kids.filter(k => !paused.includes(k));
  if (!to.length || (n.oneChild && n.kids.length !== 1) || found.certain || unanswered(found.ask, ordinary).length) throw new Error('This message may not be sent');
  // Another screen may have sent it, given it back or shown other words since: only what still waits, as it was read, goes out.
  if (!(await savedForOwner(academy, rc)).some(w => w.id === n.id && w.revision === n.revision && w.text === n.text)) throw new Error('No longer waiting');
  const stay = () => { if (!still()) throw new Left(); }; stay();
  await sayOrdinary(rc, n.oneChild ? n.kids[0] : academy, n.text, ordinary); stay();
  const queued = await call(rc, 'queue_parent_feedback', { target_academy: academy, target_observation: n.id, expected_revision: n.revision, target_request: n.id, selected_students: to, selected_media: [] }).catch(async e => { const words = asksForAnswer(e) ? await wordsToAsk(rc, { batch: n.batch, student: n.oneChild ? n.kids[0] : null }, n.text) : []; throw words.length ? new NameUnanswered('', n.id, words) : e; });
  if (!Array.isArray(queued) || queued.length !== to.length) throw new Error('Not confirmed');
  try { void rc.notify?.(n.batch, buildNotificationPayload()).catch(() => undefined); } catch { /* the update is already in the app; the owner does not wait for the phones (QA-DEF-13553) */ }
  return to;
}
