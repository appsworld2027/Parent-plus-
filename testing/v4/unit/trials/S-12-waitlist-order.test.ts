// S-12 (CP-J4): waitlist order is request time, oldest first, per batch. Unit seam: waitlistPosition in src/trials/rules.ts.
import { describe, expect, it } from 'vitest';
import { waitlistPosition, type TrialRow } from '../../../../src/trials/rules';

const w = (id: string, created: string, b = 'b3', status = 'waitlisted') => ({ id, batch_id: b, child_name: id, guardian_phone: null, note: null, status, decision_note: null, created_at: created }) as unknown as TrialRow;
describe('S-12 waitlist order', () => {
  const rows = [w('C-Zoya', '2026-11-25T09:00:00Z'), w('A-Mira', '2026-11-12T09:00:00Z'), w('B-Veer', '2026-11-20T09:00:00Z')];
  it('S-12 T9 positions follow request time, not list order: Mira 1, Veer 2, Zoya 3', () => {
    expect(['A-Mira', 'B-Veer', 'C-Zoya'].map(i => waitlistPosition(rows, i))).toEqual([1, 2, 3]);
  });
  it('S-12 T10 a decline removes the family and everyone moves up one place', () => {
    const after = rows.map(r => (r.id === 'A-Mira' ? { ...r, status: 'declined' } as unknown as TrialRow : r));
    expect(waitlistPosition(after, 'A-Mira')).toBeNull(); expect(waitlistPosition(after, 'B-Veer')).toBe(1); expect(waitlistPosition(after, 'C-Zoya')).toBe(2);
  });
  it('S-12 T11 a different batch has its own line and a non-waiting request has no place', () => {
    const mixed = [...rows, w('D-Other', '2026-11-01T09:00:00Z', 'b1'), w('E-Asked', '2026-11-01T09:00:00Z', 'b3', 'requested')];
    expect(waitlistPosition(mixed, 'D-Other')).toBe(1); expect(waitlistPosition(mixed, 'E-Asked')).toBeNull(); expect(waitlistPosition(mixed, 'A-Mira')).toBe(1);
    expect(waitlistPosition(mixed, 'missing')).toBeNull();
  });
});
