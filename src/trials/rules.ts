// Coach Plus item 7: trial requests and waitlist. Coach-private. Accepting records a decision only: no seat is held and no one is enrolled.
import { diagnostics } from '../diagnostics';
import { type ChildName, mayNameAChild } from '../shared/childNames';
import { NAMES_ANOTHER_CHILD } from '../messages/rules';
import { assertWithinPages } from '../shared/paging';
/** A8: a family that has not joined yet never reads a class name that names a child of the academy. `children` is every child, those who left too;
 *  null (not loaded, refused, or possibly cut short) gives the safe words. "Our class", because it is not their class yet. */
export const trialClassName = (name: string, children: readonly ChildName[] | null): string => (!children || mayNameAChild(name, children) ? 'our class' : name);
export const NAMES_UNCHECKED = "The children's names could not be checked, so nothing was sent. Try again in a moment.";
export const NOTE_LEFT_OUT = 'Your saved note names another child, so it was left out. Read the message before you send it.';
/** The coach's own words in a text to the family of `child`: why they may not go, or null. `others`: every other child known here; null when that is not known. */
export const trialWordsProblem = (words: string, child: string, others: readonly ChildName[] | null): string | null =>
  !words.trim() ? null : !others ? NAMES_UNCHECKED : mayNameAChild(words, others, child) ? NAMES_ANOTHER_CHILD : null;
export type NameRow = { name: string; archived_at: string | null };
/** The server cuts a read short at this many rows without saying so, so a list this long is read again page by page. */
const WHOLE_LIST = 1000, NAMES_PAGE = 500;
/** Every child of the academy, those who left too. null: refused, or not known to be whole. */
export async function allChildren(c: { from: (t: string) => any }, academy: string): Promise<NameRow[] | null> {
  const read = () => c.from('students').select('name,archived_at').eq('academy_id', academy);
  try {
    const first = await read().limit(5000); if (first.error || !first.data) return null;
    if (first.data.length < WHOLE_LIST) return first.data as NameRow[];
    const all: NameRow[] = [];
    for (let at = 0; ; at += NAMES_PAGE) {
      assertWithinPages(at, NAMES_PAGE, 'students');
      const page = await read().order('id').range(at, at + NAMES_PAGE - 1); if (page.error || !page.data) return null;
      all.push(...(page.data as NameRow[])); if (page.data.length < NAMES_PAGE) return all;
    }
  } catch { return null; }
}
export const DECLINE_REASONS = ['Batch is full', 'Age does not fit', 'Time not possible'] as const;
const withRef = (msg: string): string => {
  try { return `${msg} Reference: ${diagnostics.record('ROSTER_FAILURE').reference}`; } catch { return msg; }
};
export type Decision = 'accepted' | 'declined' | 'waitlisted';
export type TrialRow = { id: string; batch_id: string; child_name: string; guardian_phone: string | null; note: string | null; status: 'requested' | 'proposed' | Decision | 'enrolled' | 'expired' | 'cancelled'; hold_expires_at?: string | null; decision_note: string | null; created_at: string; proposed_time?: string | null; seat_offered_at?: string | null; family_reply?: 'accepted' | 'declined' | null; enrolled_student_id?: string | null; /** When the request joined the waitlist; the database orders the line by this (then created_at). */ waitlisted_at?: string | null };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export type TrialInput = { name: string; phone: string; note: string };
export function checkTrialInput(i: TrialInput): string | null {
  if (!i.name.trim()) return "Enter the child's name.";
  if (i.name.trim().length > 80) return 'Keep the name to 80 characters or fewer.';
  if (i.phone.trim().length > 30) return 'Phone is too long (30 characters at most).';
  if (i.note.trim().length > 300) return 'Keep the note to 300 characters or fewer.';
  return null;
}
// QA-DEF-2409: WhatsApp needs an international number. A 10-digit Indian mobile (optionally with 0 or 91 in front) becomes +91…; anything else must already carry its country code.
export function trialWhatsappPhone(raw: string | null | undefined): string | null {
  const v = (raw ?? '').trim().replace(/[\s().-]/g, '');
  if (/^\+[1-9]\d{7,14}$/.test(v)) return v;
  const m = /^(?:0|91)?([6-9]\d{9})$/.exec(v);
  return m ? `+91${m[1]}` : null;
}
/** Stored form (P28 follow-up to QA-DEF-2409): an Indian mobile is kept as its 10 digits, the same form the roster uses, so the enrol
 *  same-child guard (digits compared exactly) still matches; WhatsApp links add +91 on display. Anything else is stored as typed. */
export function trialStoredPhone(raw: string): string {
  const v = raw.trim(), m = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(v.replace(/[\s().-]/g, ''));
  return m ? m[1] : v;
}
/** QA-DEF-3601: after a save whose answer was lost, find the request the server may already have stored (same batch, child and stored phone, since `sinceIso`). Errors mean "not found". */
export async function findLoggedTrial(c: { from: (t: string) => any } | null | undefined, academy: string, batch: string, i: TrialInput, sinceIso: string): Promise<string | null> {
  if (!c) return null;
  try {
    const phone = trialStoredPhone(i.phone); // the server stores a blank phone as null
    const r = await c.from('trial_requests').select('id').eq('academy_id', academy).eq('batch_id', batch)[phone ? 'eq' : 'is']('guardian_phone', phone || null).eq('child_name', i.name.trim()).gte('created_at', sinceIso).limit(1);
    const id = !r.error && Array.isArray(r.data) ? r.data[0]?.id : null; return typeof id === 'string' ? id : null;
  } catch { return null; }
}
/** Why there is no WhatsApp button: nothing saved, or a saved number WhatsApp cannot use. */
export const noWhatsappReason = (raw: string | null | undefined, kind: 'reply' | 'message'): string => (raw ?? '').trim()
  ? `WhatsApp needs this number with its country code (for example +91 98765 43210), so no WhatsApp ${kind}.`
  : `No phone number saved, so no WhatsApp ${kind}.`;
// Position among waitlisted requests of the same batch, oldest first (1 = first in line). Null when not waitlisted.
export function waitlistPosition(rows: TrialRow[], id: string): number | null {
  const me = rows.find(r => r.id === id); if (!me || me.status !== 'waitlisted') return null;
  const at = (r: TrialRow) => Date.parse(r.waitlisted_at ?? r.created_at);
  // F6 (P116): same order as the database (offer_trial_seat, decide_trial_request): waitlisted_at, then created_at, then id.
  const line = rows.filter(r => r.batch_id === me.batch_id && r.status === 'waitlisted').sort((a, b) => at(a) - at(b) || Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id));
  return line.findIndex(r => r.id === id) + 1;
}
export function replyText(o: { academy: string; batch: string; child: string; decision: Decision; note: string; position: number | null }): string {
  const note = o.note.trim() ? `\n${o.note.trim()}` : '';
  if (o.decision === 'accepted') return `Hello from ${o.academy}. We would be glad to welcome ${o.child} to a trial class in ${o.batch}.${note}\nPlease reply to confirm. We do not hold a place until we have heard from you.`;
  if (o.decision === 'waitlisted') return `Hello from ${o.academy}. ${o.child} is number ${o.position ?? 1} on the waitlist for ${o.batch}.${note}\nWe will message you if a place opens. Being on the waitlist does not hold a place.`;
  return `Hello from ${o.academy}. Thank you for asking about ${o.batch}. We are not able to offer ${o.child} a trial there right now.${note}\nYou are welcome to ask again later.`;
}
const fail = (m: string) => ({ ok: false as const, reason: m });
export async function logTrial(c: RpcLike | null | undefined, batch: string, i: TrialInput): Promise<{ ok: true; id: string | null } | { ok: false; reason: string }> {
  const bad = checkTrialInput(i); if (bad) return fail(bad); if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('log_trial_request', { target_batch: batch, name_in: i.name.trim(), phone_in: trialStoredPhone(i.phone), note_in: i.note.trim() }); if (r.error) return fail('Could not save the request. Try again.'); return { ok: true, id: typeof r.data === 'string' ? r.data : null }; }
  catch { return fail('Could not save the request. Check the connection and try again.'); }
}
// Plain-English refusals from the database that are safe to show as they are (S-09 T1 pack wording, S-09 T5 archived batch).
const SAFE_DECIDE_REFUSALS: [string, string][] = [['The last place is taken. Propose another time.', 'The last place is taken. Propose another time.'], ['Batch unavailable', 'This batch is archived, so no seat was held.'], ['Request is closed', 'This request is already closed. Reload to see its latest state.'], ['Already decided', 'That change is not allowed now.'], ['The oldest waiting family is offered first', 'The family waiting longest is offered a place first.'], ['Another family already has an open offer', 'Another family has an open seat offer. Wait for their reply first.']];
export async function decideTrial(c: RpcLike | null | undefined, id: string, decision: Decision | 'cancelled', note: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('decide_trial_request', { target_request: id, decision, note_in: note.trim() }); if (r.error) { const m = r.error.message ?? ''; const known = SAFE_DECIDE_REFUSALS.find(([k]) => m.includes(k)); return fail(known ? known[1] : withRef('Could not save the decision. Check the connection and try again.')); } return { ok: true }; }
  catch { return fail('Could not save the decision. Check the connection and try again.'); }
}

// G1: propose a time, seat offer, enrol. Nothing is held until the coach sends a seat offer; enrolling is a separate confirm step.
export function checkProposal(t: string): string | null { const n = t.trim(); if (!n) return 'Enter a day and time to propose.'; if (n.length > 120) return 'Keep the proposed time to 120 characters or fewer.'; return null; }
export function proposeText(o: { academy: string; batch: string; child: string; time: string }): string { return `Hello from ${o.academy}. We can offer ${o.child} a trial class in ${o.batch} at: ${o.time.trim()}.\nPlease reply to confirm. We do not hold a place until we have heard from you.`; }
export function seatOfferText(o: { academy: string; batch: string; child: string }): string { return `Hello from ${o.academy}. Good news: a place has opened for ${o.child} in ${o.batch} and we are holding it for you.\nPlease reply yes or no to confirm it.`; }
export function welcomeText(o: { academy: string; batch: string; child: string }): string { return `Hello from ${o.academy}. ${o.child} is now enrolled in ${o.batch}. We look forward to seeing you in class.`; }
// DEF-A4: a request is accepted only once a time is proposed, and enrolled only once the family has said yes (waitlisted ones also need the seat offer). Mirrors supabase/candidates/202612010003_trial_guards.sql.
const CLOSED_STATUSES: TrialRow['status'][] = ['declined', 'enrolled', 'expired', 'cancelled'];
export function canAccept(r: TrialRow): boolean { return !CLOSED_STATUSES.includes(r.status) && !!r.proposed_time?.trim(); }
export function canEnrol(r: TrialRow): boolean { return canAccept(r) && r.family_reply === 'accepted' && (r.status === 'accepted' || (r.status === 'waitlisted' && !!r.seat_offered_at)); }
type Done = { ok: true } | { ok: false; reason: string };
async function call(c: RpcLike | null | undefined, fn: string, args: Record<string, unknown>, failMsg: string): Promise<{ ok: true; data: unknown } | { ok: false; reason: string }> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc(fn, args); if (r.error) return fail(failMsg); return { ok: true, data: r.data }; } catch { return fail(`${failMsg} Check the connection.`); }
}
export async function proposeTrialTime(c: RpcLike | null | undefined, id: string, time: string): Promise<Done> { const bad = checkProposal(time); if (bad) return fail(bad); const r = await call(c, 'propose_trial_time', { target_request: id, proposal_in: time.trim() }, 'Could not save the proposed time. Try again.'); return r.ok ? { ok: true } : r; }
export async function offerTrialSeat(c: RpcLike | null | undefined, id: string): Promise<Done> { const r = await call(c, 'offer_trial_seat', { target_request: id }, 'Could not send the seat offer. Only waitlisted requests can have one.'); return r.ok ? { ok: true } : r; }
export async function logSeatReply(c: RpcLike | null | undefined, id: string, reply: 'accepted' | 'declined'): Promise<Done> { const r = await call(c, 'log_seat_reply', { target_request: id, reply_in: reply }, 'Could not save the family reply. It may already be logged.'); return r.ok ? { ok: true } : r; }
const SAME_NAME_REFUSALS = ['already exists without a matching phone', 'More than one child matches this name', 'is already in your academy'];
const SAFE_ENROL_REFUSALS = [...SAME_NAME_REFUSALS, 'Review the ended enrolment before rejoining'];
// QA-DEF-5901 (P116): known database refusals get a plain sentence with a next step; anything else says nothing changed (never a guess such as "already enrolled").
const ENROL_REFUSALS: [string, string][] = [['No seat is free in this batch', 'No seat is free in this batch. Raise the batch size or ask the family to wait.'], ['Not ready to enrol', 'Not ready to enrol yet: the family must say yes to the time first.'], ['Batch unavailable', 'This batch is archived. Choose another batch for the child.'], ['Sign in first', 'Please sign in again before enrolling.'], ['Not available', 'This request is not available for your account. Refresh and try again.'], ['Guardian name too long', 'Keep the guardian name to 100 characters or fewer.']];
const ENROL_UNKNOWN = 'Could not enrol. Nobody was enrolled and the request is unchanged. Reload and try again; if it fails again, report it from Help.';
/** True when the database refused because a child with the same name already exists (S-11): the screen shows the never-merge warning. */
export const isSameNameRefusal = (reason: string) => SAME_NAME_REFUSALS.some(x => reason.includes(x));
/** confirmNew: the coach recorded the parent's confirmation that this is a different child; the database then always creates a NEW child (never a merge). */
export async function enrolTrialChild(c: RpcLike | null | undefined, id: string, guardian: string, confirmNew = false): Promise<{ ok: true; studentId: string | null } | { ok: false; reason: string }> {
  if (guardian.trim().length > 100) return fail('Keep the guardian name to 100 characters or fewer.');
  if (!c) return fail('Not available right now.');
  try {
    const r = await c.rpc('enrol_trial_child', { target_request: id, guardian_name_in: guardian.trim(), ...(confirmNew ? { confirm_new_child: true } : {}) });
    if (r.error) { const m = r.error.message ?? ''; const known = ENROL_REFUSALS.find(([k]) => m.includes(k)); return fail(SAFE_ENROL_REFUSALS.some(x => m.includes(x)) ? m : known ? known[1] : withRef(ENROL_UNKNOWN)); } // only our own plain-English refusals are shown
    return { ok: true, studentId: typeof r.data === 'string' ? r.data : null };
  } catch { return fail(withRef('Could not enrol. Nobody was enrolled and the request is unchanged. Check the connection and try again.')); }
}
