// DEF-A4: the app-side readiness rule matches the database rule. Browserless.
import { describe, expect, it } from 'vitest';
import { canEnrol, canAccept, type TrialRow } from '../src/trials/rules';
const base: TrialRow = { id: 'r', batch_id: 'b', child_name: 'Fictional Kid', guardian_phone: null, note: null, status: 'accepted', decision_note: null, created_at: '2026-11-01T00:00:00Z' };
describe('trial guards rules', () => {
  it('TG-U1 canEnrol needs a proposed time and a family yes', () => {
    expect(canEnrol({ ...base })).toBe(false);
    expect(canEnrol({ ...base, proposed_time: 'Sat 4 pm' })).toBe(false);
    expect(canEnrol({ ...base, family_reply: 'accepted' })).toBe(false);
    expect(canEnrol({ ...base, proposed_time: 'Sat 4 pm', family_reply: 'accepted' })).toBe(true);
    expect(canEnrol({ ...base, proposed_time: 'Sat', family_reply: 'declined' })).toBe(false);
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
});
