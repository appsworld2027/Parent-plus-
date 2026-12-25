// An approved message to its families. Children go onto the list through src/v6/outbox/students.ts.
import type { Words } from '../../library';
import { always } from '../../ui/v6/still';
import { approveVoiceDraft, defaultReviewClient, type ReviewClient, type ReviewItem } from '../../voice/service';

export type NewChild = { id: string; name: string };
export type Outgoing = { /** Made once per wording, so a second tap or a retry sends the same message, never a second one. */ id: string; academy: string; batch: string; child: string | null; text: string; starts: string[]; inClass: { id: string; name: string }[]; everyone: { id: string; name: string; left?: boolean }[]; skills: string[]; milestone: string; /** The words of the text the coach said are no names. */ ordinary?: string[] };
const request = (m: Outgoing, t?: Words) => { const item: ReviewItem = { id: m.id, studentId: m.child, text: m.text, scope: m.child ? 'student' : 'batch', decision: 'approve', flag: null };
  return { academy: m.academy, batch: m.batch, draftId: null, items: [item], batchStudents: m.inClass, everyone: m.everyone, starts: m.starts, ordinary: { [m.id]: m.ordinary ?? [] }, ...(t && { t }) }; };
/** An invited coach's approved words: only the academy's owner may send to families, so they are checked and saved, and go nowhere. */
export async function saveForOwner(m: Outgoing, rc: ReviewClient = defaultReviewClient(), t?: Words, still = always): Promise<void> { await approveVoiceDraft({ ...request(m, t), saveOnly: true, still }, rc); }
/** The only way a message from the form leaves: called by "Approve and send" with the words on the screen (V6-R-24). The checks and the two server calls are the voice review's own. */
export async function sendApproved(m: Outgoing, rc: ReviewClient = defaultReviewClient(), t?: Words, still = always): Promise<void> {
  await approveVoiceDraft({ ...request(m, t), still }, rc);
  // What was seen in one child feeds their progress. A group message is about no child, so it adds to nobody's. The message is already sent: a failure here is not one.
  if (m.child && (m.skills.length || m.milestone.trim())) try { await rc.rpc('v6_save_feedback_facts', { target_observation: m.id, seen_skills: m.skills, reached_milestone: m.milestone.trim() }); } catch { /* progress only */ }
}
