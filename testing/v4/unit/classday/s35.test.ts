// S-35 Make-up request / propose / accept; full class refused; original absence never changes. Fictional data.
import { describe, expect, it } from 'vitest';
import { acceptMakeup, proposeMakeup, requestMakeup, slotHasRoom, type MakeupCase } from '../../../../src/classes/makeupFlow';

const NOW = '2026-11-28T10:00:00Z';
const absence = { sessionId: 's-21nov', studentId: 'ria', status: 'excused' as const };
const slot = (booked: number, capacity = 8) => ({ id: 'slot-1', startsAt: '2026-12-05T11:30:00Z', capacity, booked });
const open = (): MakeupCase => { const r = requestMakeup([], absence, NOW); if (!r.ok) throw new Error(r.reason); return r.case; };

describe('S-35 make-up flow', () => {
  it('S-35 eligible excused absence: parent requests, coach proposes, parent accepts', () => {
    const c = open(); expect(c.state).toBe('requested');
    const p = proposeMakeup(c, slot(7), NOW); expect(p.ok && p.case.state).toBe('proposed');
    if (!p.ok) throw new Error(); const a = acceptMakeup(p.case, 'ria', slot(7), NOW);
    expect(a.ok && a.case.state).toBe('accepted'); expect(a.ok && a.slot.booked).toBe(8);
  });
  it('S-35 a not-eligible absence (present or absent unexcused) cannot request', () => {
    expect(requestMakeup([], { ...absence, status: 'present' as never }, NOW).ok).toBe(false);
    expect(requestMakeup([], { ...absence, status: 'absent' as never }, NOW).ok).toBe(false);
  });
  it('S-35 full class 8/8 is refused, 7/8 is fine (boundary)', () => {
    expect(slotHasRoom(slot(8))).toBe(false); expect(slotHasRoom(slot(7))).toBe(true);
    const r = proposeMakeup(open(), slot(8), NOW); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason).toMatch(/full/i);
  });
  it('S-35 accept after the slot filled is refused and nothing is booked', () => {
    const p = proposeMakeup(open(), slot(7), NOW); if (!p.ok) throw new Error();
    const a = acceptMakeup(p.case, 'ria', slot(8), NOW); expect(a.ok).toBe(false);
  });
  it('S-35 an expired proposal cannot be accepted', () => {
    const p = proposeMakeup(open(), slot(3), NOW); if (!p.ok) throw new Error();
    const a = acceptMakeup(p.case, 'ria', slot(3), '2026-12-20T10:00:00Z'); expect(a.ok).toBe(false); if (!a.ok) expect(a.reason).toMatch(/expired/i);
  });
  it('S-35 two requests for one absence create one case', () => {
    const c = open(); const again = requestMakeup([c], absence, NOW); expect(again.ok).toBe(false);
  });
  it('S-35 another child cannot accept', () => {
    const p = proposeMakeup(open(), slot(3), NOW); if (!p.ok) throw new Error();
    expect(acceptMakeup(p.case, 'kiara', slot(3), NOW).ok).toBe(false);
  });
  it('S-35 accepting twice books one seat only', () => {
    const p = proposeMakeup(open(), slot(3), NOW); if (!p.ok) throw new Error();
    const a = acceptMakeup(p.case, 'ria', slot(3), NOW); if (!a.ok) throw new Error();
    expect(acceptMakeup(a.case, 'ria', a.slot, NOW).ok).toBe(false);
  });
  it('S-35 the original absence record is never changed', () => {
    const before = JSON.stringify(absence); const p = proposeMakeup(open(), slot(3), NOW); if (!p.ok) throw new Error();
    acceptMakeup(p.case, 'ria', slot(3), NOW); expect(JSON.stringify(absence)).toBe(before);
  });
});
