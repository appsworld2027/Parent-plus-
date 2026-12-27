// An approved message to its families. Children go onto the list through src/v6/outbox/students.ts.
import { shipped, type Words } from '../../library';
import { always } from '../../ui/v6/still';
import { FirstMessage, approveVoiceDraft, defaultReviewClient, stopFirst, type ReviewClient, type ReviewItem } from '../../voice/service';
import { returnedToMe } from './ownerReview';

export type NewChild = { id: string; name: string };
export type Outgoing = { /** From numberFor: a second tap, a retry and changed words go under the same one, so a family never gets both. */ id: string; academy: string; batch: string; child: string | null; text: string; starts: string[]; /** Its sentences that are the app's own suggestion. */ own?: string[]; inClass: { id: string; name: string; paused?: boolean }[]; everyone: { id: string; name: string; left?: boolean }[]; skills: string[]; milestone: string; /** The words of the text the coach said are no names. */ ordinary?: string[] };
const request = (m: Outgoing, t?: Words) => { const item: ReviewItem = { id: m.id, studentId: m.child, text: m.text, scope: m.child ? 'student' : 'batch', decision: 'approve', flag: null };
  return { academy: m.academy, batch: m.batch, draftId: null, items: [item], batchStudents: m.inClass, everyone: m.everyone, starts: m.starts, own: m.own, ordinary: { [m.id]: m.ordinary ?? [] }, ...(t && { t }) }; };
/** The number a message was approved under, its child and words, and the children it was for. */
export type First = { id: string; words: string; to?: string[]; /** The words of it the coach said are no names: the server forgets that after ten minutes (QA-DEF-14958). */ ordinary?: string[]; /** The message the owner gave back, which this one replaces. */ after?: string };
/** The number for these words after an earlier Approve (QA-DEF-14950). The same children: the same number, so the new words take the place of the first or the server refuses them. Other children: a saved note cannot
 *  change them, so the first is stopped before a new number is given. Throws FirstMessage when it has gone or nobody can say; the coach then decides (`anyway`). */
export async function numberFor(first: First | undefined, m: Omit<Outgoing, 'id'>, { fresh, anyway = false, sends = true }: { fresh: string; anyway?: boolean; /** false: an invited coach, whose words go to the owner. */ sends?: boolean }, rc: ReviewClient = defaultReviewClient(), t: Words = shipped): Promise<First> {
  const to = (m.child ? [m.child] : m.inClass.filter(k => !k.paused).map(k => k.id)).sort(), now: First = { id: fresh, words: `${m.child ?? ''} ${m.text}`, to, ordinary: m.ordinary ?? [] }; if (!first || anyway) return now;
  const cut = first.words.indexOf(' '), child = first.words.slice(0, cut), text = first.words.slice(cut + 1).trim(), was = first.to ?? (child ? [child] : m.child ? [] : to) /* kept by an earlier version of the app */, same = child === (m.child ?? '') && was.join() === to.join();
  if (same && first.words === now.words) return m.ordinary?.length ? { ...first, ordinary: m.ordinary } : first; // the server may have asked only at the first try (QA-DEF-14962)
  // Given back by the owner: asked again under that number, the owner would not see it (QA-DEF-14955).
  if (same) return !sends && (await returnedToMe(m.academy, rc).catch(() => [])).some(n => n.id === first.id) ? { ...now, after: first.id } : { ...first, ...now, id: first.id };
  const read = async () => { const there = rc.stored ? await rc.stored(first.id).catch(() => undefined) : undefined; if (there === undefined || there?.gone === null) throw new FirstMessage(t('review.first-not-known'), 'unknown', first.id); if (there?.gone) throw new FirstMessage(t('review.first-went'), 'went', first.id); return there; };
  const there = await read(); if (!there || !sends) return now; // never saved: it was never sent either
  const stopped = await stopFirst({ academy: m.academy, batch: m.batch, id: first.id, revision: there.revision, text, child: !!child, to: was, ordinary: first.ordinary ?? [] }, rc);
  await read(); if (!stopped) throw new FirstMessage(t('review.first-not-known'), 'unknown', first.id); return now;
}
/** An invited coach's approved words: only the academy's owner may send to families, so they are checked and saved, and go nowhere. */
export async function saveForOwner(m: Outgoing, rc: ReviewClient = defaultReviewClient(), t?: Words, still = always): Promise<void> { await approveVoiceDraft({ ...request(m, t), saveOnly: true, still }, rc); }
/** The only way a message from the form leaves: called by "Approve and send" with the words on the screen (V6-R-24). The checks and the two server calls are the voice review's own. */
export async function sendApproved(m: Outgoing, rc: ReviewClient = defaultReviewClient(), t?: Words, still = always): Promise<void> {
  await approveVoiceDraft({ ...request(m, t), still }, rc);
  // What was seen in one child feeds their progress. A group message is about no child, so it adds to nobody's. The message is already sent: a failure here is not one.
  if (m.child && (m.skills.length || m.milestone.trim())) try { await rc.rpc('v6_save_feedback_facts', { target_observation: m.id, seen_skills: m.skills, reached_milestone: m.milestone.trim() }); } catch { /* progress only */ }
}
