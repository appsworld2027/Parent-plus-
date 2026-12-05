// S-41 unit leg: the coach-facing leave rules and wording (prototype v4 V.leave "Last day in this batch", A.leavedo messages).
import { describe, expect, it } from 'vitest';
import { endDateProblem, leaveMessage } from '../../../../src/roster/lifecycle';

const enrol = { starts_on: '2026-10-01', ends_on: null };
describe('S-41 leave date rules', () => {
  it('S-41 T12 the end date may not be before the start date: 2026-09-30 is refused, 2026-10-01 is allowed', () => {
    expect(endDateProblem('2026-09-30', enrol, '2026-12-05')).toContain('before');
    expect(endDateProblem('2026-10-01', enrol, '2026-12-05')).toBeNull();
  });
  it('S-41 T13 empty and impossible dates are refused (X1)', () => {
    for (const bad of ['', '30-11-2026', '2026-02-30', '2026-13-01']) expect(endDateProblem(bad, enrol, '2026-12-05'), bad).toMatch(/date/i);
  });
  it('S-41 T14 the leave message for 30 Nov says she left and earlier attendance is kept', () => {
    expect(leaveMessage('Clay Juniors', 'Ria', '2026-11-30', '2026-12-05')).toBe('Ria left Clay Juniors on 2026-11-30. Earlier attendance is kept.');
  });
});
