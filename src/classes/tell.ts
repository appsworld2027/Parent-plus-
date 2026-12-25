// One message about one change to one or more classes of a batch, for every door of the earlier screens (QA-DEF-13782, 13783, 13786 to 13789, 13771).
// The rule: the message has the key of the press it belongs to, so a retry never tells families twice and a later change with the same words is told again; and message and mark are one step (tell_class_families),
// so a class counts as told only when families have read what it is now.
import { sendUnderKey, tellFamilies } from '../v6/classes/service';
import type { ClassSession } from './model';

export const NOBODY = 'No family of this class is connected in the app yet, so nobody has been told. Please call them.';
/** `sessions`: the classes as they are now. `key`: of this one press, the same for a retry. Answers how many children's parents have it; null: nobody can say. Throws where it is not certain that every class is told; pressed again, the same key goes on from there. */
export async function tellChange(batchId: string, sessions: Pick<ClassSession, 'id' | 'status' | 'starts_at'>[], message: string, key: string, /** The change was made here just now: "told already" is then about an earlier change. */ mine = false): Promise<number | null> {
  let reached: number | null | undefined;
  for (const s of sessions) {
    // The first stores the message, the others find it under its key and are marked.
    const tell = () => tellFamilies({ id: s.id, batchId, session: { status: s.status, starts_at: s.starts_at } }, message, 0, {}, '', [], key);
    let r = await tell(); if (r.told === false && r.recipients) r = await tell(); // an older message with these words was found, and something newer has gone out since: this one is new
    const now = mine && r.duplicate === true && r.recipients == null ? await sendUnderKey(batchId, message, key) : r;
    if (reached === undefined || (now.recipients ?? 0) > (reached ?? 0)) reached = now.recipients ?? null;
  }
  return sessions.length ? reached ?? null : (await sendUnderKey(batchId, message, key)).recipients ?? null;
}
