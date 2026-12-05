// S-35 make-up flow (pure). Parent requests, coach proposes a slot, parent accepts. It never changes attendance, the original class or the enrolment.
export type MakeupState = 'requested' | 'proposed' | 'accepted' | 'expired';
export type Absence = { sessionId: string; studentId: string; status: 'excused' | 'absent' | 'present' | 'late' };
export type Slot = { id: string; startsAt: string; capacity: number; booked: number };
export type MakeupCase = { sessionId: string; studentId: string; state: MakeupState; slotId: string | null; requestedAt: string; proposedAt: string | null; expiresAt: string | null };
type Fail = { ok: false; reason: string };
export const PROPOSAL_DAYS = 7;
export const slotHasRoom = (s: Slot) => s.booked < s.capacity;
const fail = (reason: string): Fail => ({ ok: false, reason });
// Only an excused absence is eligible; one case per absence.
export function requestMakeup(existing: MakeupCase[], a: Absence, at: string): { ok: true; case: MakeupCase } | Fail {
  if (a.status !== 'excused') return fail('Only an excused absence can have a make-up.');
  if (existing.some(c => c.sessionId === a.sessionId && c.studentId === a.studentId)) return fail('A make-up was already requested for this class.');
  return { ok: true, case: { sessionId: a.sessionId, studentId: a.studentId, state: 'requested', slotId: null, requestedAt: at, proposedAt: null, expiresAt: null } };
}
export function proposeMakeup(c: MakeupCase, slot: Slot, at: string): { ok: true; case: MakeupCase } | Fail {
  if (c.state !== 'requested') return fail('This make-up is already decided.');
  if (!slotHasRoom(slot)) return fail('That class is full. Pick another slot.');
  return { ok: true, case: { ...c, state: 'proposed', slotId: slot.id, proposedAt: at, expiresAt: new Date(Date.parse(at) + PROPOSAL_DAYS * 86_400_000).toISOString() } };
}
// The caller passes the CURRENT slot so a slot filled since the proposal is caught.
export function acceptMakeup(c: MakeupCase, byStudent: string, slot: Slot, at: string): { ok: true; case: MakeupCase; slot: Slot } | Fail {
  if (byStudent !== c.studentId) return fail('Not available.');
  if (c.state !== 'proposed' || slot.id !== c.slotId) return fail('This make-up cannot be accepted now.');
  if (c.expiresAt && Date.parse(at) > Date.parse(c.expiresAt)) return fail('This proposal has expired.');
  if (!slotHasRoom(slot)) return fail('That class is now full.');
  return { ok: true, case: { ...c, state: 'accepted' }, slot: { ...slot, booked: slot.booked + 1 } };
}
