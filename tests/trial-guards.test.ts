// DEF-A4: the app-side readiness rule matches the database rule. Browserless.
import { describe, expect, it } from 'vitest';
import { canEnrol, canAccept, enrolTrialChild, type TrialRow } from '../src/trials/rules';
const base: TrialRow = { id: 'r', batch_id: 'b', child_name: 'Fictional Kid', guardian_phone: null, note: null, status: 'accepted', decision_note: null, created_at: '2026-11-01T00:00:00Z' };
describe('trial guards rules', () => {
  it('TG-U1 canEnrol needs a proposed time and a family yes', () => {
    expect(canEnrol({ ...base })).toBe(false);
    expect(canEnrol({ ...base, proposed_time: 'Sat 4 pm' })).toBe(false);
    expect(canEnrol({ ...base, family_reply: 'accepted' })).toBe(false);
    expect(canEnrol({ ...base, proposed_time: 'Sat 4 pm', family_reply: 'accepted' })).toBe(true);
    expect(canEnrol({ ...base, proposed_time: 'Sat', family_reply: 'declined' })).toBe(false);
  });
  it('TG-U4 review: accepted with a family yes but no proposed time is not enrollable', () => {
    expect(canEnrol({ ...base, family_reply: 'accepted', proposed_time: null })).toBe(false);
    expect(canEnrol({ ...base, family_reply: 'accepted', proposed_time: '  ' })).toBe(false);
  });
  it('TG-U2 canEnrol for waitlisted needs the seat offer too', () => {
    expect(canEnrol({ ...base, status: 'waitlisted', proposed_time: 'Sat', family_reply: 'accepted' })).toBe(false);
    expect(canEnrol({ ...base, status: 'waitlisted', proposed_time: 'Sat', family_reply: 'accepted', seat_offered_at: 'x' })).toBe(true);
  });
  it('TG-U3 canAccept needs a proposed time', () => {
    expect(canAccept({ ...base, status: 'requested' })).toBe(false);
    expect(canAccept({ ...base, status: 'requested', proposed_time: ' ' })).toBe(false);
    expect(canAccept({ ...base, status: 'requested', proposed_time: 'Sat' })).toBe(true);
  });
  it('TG-U5 review: the coach sees the database refusal for a matching child, other failures stay generic', async () => {
    const mk = (message: string) => ({ rpc: async () => ({ data: null, error: { message } }) });
    const a = await enrolTrialChild(mk('A child with this name already exists without a matching phone. Add the phone in the roster or confirm the child first'), 'r', '');
    expect(a).toEqual({ ok: false, reason: 'A child with this name already exists without a matching phone. Add the phone in the roster or confirm the child first' });
    const b = await enrolTrialChild(mk('Review the ended enrolment before rejoining'), 'r', ''); expect(b.ok === false && b.reason).toBe('Review the ended enrolment before rejoining');
    const c = await enrolTrialChild(mk('boom internal detail'), 'r', ''); expect(c.ok === false && c.reason).toContain('Could not enrol'); expect(c.ok === false && c.reason).not.toContain('boom');
  });
});
