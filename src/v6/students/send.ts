// The two writes of this lane that matter most: children onto the list, and an approved message to its families.
import { saveStudent } from '../../roster/service';
import { approveVoiceDraft, defaultReviewClient, type ReviewClient, type ReviewItem } from '../../voice/service';

export type NewChild = { id: string; name: string };
/** Saves each child on its own. The ids are made once, so trying again cannot save a child twice. Returns the ones not saved. */
export async function addChildren(academy: string, kids: NewChild[], batch: string | null, save: typeof saveStudent = saveStudent): Promise<NewChild[]> {
  const left: NewChild[] = [];
  for (const k of kids) {
    try { await save(academy, { id: k.id, name: k.name, age: '', guardian: '', email: '', phone: '', batches: batch ? [batch] : [] }); } catch { left.push(k); }
  }
  return left;
}
export type Outgoing = { /** Made once per wording, so a second tap or a retry sends the same message, never a second one. */ id: string; academy: string; batch: string; child: string | null; text: string; starts: string[]; inClass: { id: string; name: string }[]; everyone: { id: string; name: string }[]; skills: string[]; milestone: string };
const request = (m: Outgoing) => { const item: ReviewItem = { id: m.id, studentId: m.child, text: m.text, scope: m.child ? 'student' : 'batch', decision: 'approve', flag: null };
  return { academy: m.academy, batch: m.batch, draftId: null, items: [item], batchStudents: m.inClass, everyone: m.everyone, starts: m.starts }; };
/** An invited coach's approved words: only the academy's owner may send to families, so they are checked and saved, and go nowhere. */
export async function saveForOwner(m: Outgoing, rc: ReviewClient = defaultReviewClient()): Promise<void> { await approveVoiceDraft({ ...request(m), saveOnly: true }, rc); }
/** The only way a message from the form leaves: called by "Approve and send" with the words on the screen (V6-R-24). The checks and the two server calls are the voice review's own. */
export async function sendApproved(m: Outgoing, rc: ReviewClient = defaultReviewClient()): Promise<void> {
  await approveVoiceDraft(request(m), rc);
  // What was seen in one child feeds their progress. A group message is about no child, so it adds to nobody's. The message is already sent: a failure here is not one.
  if (m.child && (m.skills.length || m.milestone.trim())) try { await rc.rpc('v6_save_feedback_facts', { target_observation: m.id, seen_skills: m.skills, reached_milestone: m.milestone.trim() }); } catch { /* progress only */ }
}
