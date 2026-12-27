import { localParts } from './model';
import { isPausedOn, type Pause } from '../roster/pauses';
// G3 make-up classes: a make-up is an offer record. It never changes attendance, the original class or the enrolment.
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export type MakeupOffer = { id: string; student_id: string; original_session_id: string; reason: 'excused' | 'cancelled'; proposed_time: string; status: 'offered' | 'accepted' | 'declined' | 'completed' };
export type Member = { id: string; name: string; phone: string | null; starts_on?: string | null; ends_on?: string | null; /** With `pauses`: days this child was paused or away, no make-up for a class cancelled then. */ enrolment?: string; pauses?: Pause[] };
export type Candidate = { sessionId: string; startsAt: string; reason: 'excused' | 'cancelled'; student: Member };
export const WINDOW_DAYS = 45, MAX_CANDIDATES = 60;
export const checkMakeupTime = (t: string): string | null => { const n = t.trim(); if (!n) return 'Enter a day and time for the make-up.'; if (n.length > 120) return 'Keep the time to 120 characters or fewer.'; return null; };
export function makeupCandidates(sessions: { id: string; starts_at: string; status: string }[], attendance: { session_id: string; student_id: string; status: string }[], members: Member[], offers: { student_id: string; original_session_id: string }[], now: Date, timezone = 'Asia/Kolkata', limit = MAX_CANDIDATES): Candidate[] {
  const from = now.getTime() - WINDOW_DAYS * 86_400_000, taken = new Set(offers.map(o => `${o.original_session_id}|${o.student_id}`)), out: Candidate[] = [];
  for (const s of [...sessions].sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))) {
    const t = Date.parse(s.starts_at); if (t < from || t > now.getTime()) continue; const day = localParts(s.starts_at, timezone).date; const inDates = (m: Member) => (!m.starts_on || m.starts_on <= day) && (!m.ends_on || m.ends_on >= day);
    if (s.status === 'cancelled') { for (const m of members) if (inDates(m) && !isPausedOn(m.pauses, m.enrolment, day) && !taken.has(`${s.id}|${m.id}`)) out.push({ sessionId: s.id, startsAt: s.starts_at, reason: 'cancelled', student: m }); }
    else for (const a of attendance) { const m = members.find(x => x.id === a.student_id); if (a.session_id === s.id && a.status === 'excused' && m && inDates(m) && !taken.has(`${s.id}|${m.id}`)) out.push({ sessionId: s.id, startsAt: s.starts_at, reason: 'excused', student: m }); }
  }
  return out.slice(0, limit);
}
export const makeupText = (o: { academy: string; batch: string; child: string; missed: string; time: string }) => `Hello from ${o.academy}. We would like to offer ${o.child} a make-up for the ${o.batch} class on ${o.missed}: ${o.time.trim()}.\nPlease reply yes or no so we know.`;
type Done = { ok: true } | { ok: false; reason: string };
const fail = (reason: string) => ({ ok: false as const, reason });
async function call(c: RpcLike | null | undefined, fn: string, args: Record<string, unknown>, msg: string): Promise<{ ok: true; data: unknown } | { ok: false; reason: string }> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc(fn, args); return r.error ? fail(msg) : { ok: true, data: r.data }; } catch { return fail(`${msg} Check the connection.`); }
}
export async function offerMakeup(c: RpcLike | null | undefined, session: string, student: string, time: string): Promise<{ ok: true; id: string | null } | { ok: false; reason: string }> {
  const bad = checkMakeupTime(time); if (bad) return fail(bad);
  const r = await call(c, 'offer_makeup', { target_session: session, target_student: student, proposed_in: time.trim() }, 'Could not save the make-up offer. It may already exist.'); return r.ok ? { ok: true, id: typeof r.data === 'string' ? r.data : null } : r;
}
export async function replyMakeup(c: RpcLike | null | undefined, offer: string, reply: 'accepted' | 'declined'): Promise<Done> { const r = await call(c, 'log_makeup_reply', { target_offer: offer, reply_in: reply }, 'Could not save the family reply. It may already be logged.'); return r.ok ? { ok: true } : r; }
export async function completeMakeupOffer(c: RpcLike | null | undefined, offer: string): Promise<Done> { const r = await call(c, 'complete_makeup', { target_offer: offer }, 'Could not mark the make-up done. The family must have said yes.'); return r.ok ? { ok: true } : r; }
// S-35 (candidate 202612051310_makeup_request_accept): parent requests, coach proposes a slot with room, the child's own parent accepts. Never a false success.
export async function requestMakeup(c: RpcLike | null | undefined, session: string, student: string): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const r = await call(c, 'request_makeup', { target_session: session, target_student: student }, 'Could not send the make-up request. It may already be requested.');
  return r.ok && typeof r.data === 'string' && r.data ? { ok: true, id: r.data } : r.ok ? fail('Could not send the make-up request.') : r;
}
export async function createMakeupSlot(c: RpcLike | null | undefined, batch: string, startsAt: string, capacity: number, booked: number): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const r = await call(c, 'create_makeup_slot', { target_batch: batch, starts_in: startsAt, capacity_in: capacity, booked_in: booked }, 'Could not save the make-up class. Check the class size.');
  return r.ok && typeof r.data === 'string' && r.data ? { ok: true, id: r.data } : r.ok ? fail('Could not save the make-up class.') : r;
}
export async function proposeMakeupSlot(c: RpcLike | null | undefined, request: string, slot: string): Promise<{ ok: true; expiresAt: string } | { ok: false; reason: string }> {
  const r = await call(c, 'propose_makeup_slot', { target_request: request, target_slot: slot }, 'Could not propose that class. It may be full.');
  return r.ok && typeof r.data === 'string' && r.data ? { ok: true, expiresAt: r.data } : r.ok ? fail('Could not propose that class.') : r;
}
export async function acceptMakeup(c: RpcLike | null | undefined, request: string): Promise<Done> {
  const r = await call(c, 'accept_makeup', { target_request: request }, 'Could not accept. The class may be full or the proposal expired.');
  return r.ok && r.data === true ? { ok: true } : r.ok ? fail('Could not accept the make-up.') : r;
}
