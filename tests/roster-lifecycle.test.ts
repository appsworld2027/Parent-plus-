// P5-3/4 restore and leave-one-batch rules (gaps 3.1-F2, 3.2-F6, 3.2-F4). Scenarios RST-APP-*, END-APP-*.
import { describe, expect, it } from 'vitest';
import { archiveBatchFailure, endDateProblem, leaveMessage, restoreBatchFailure, restoreStudentNotice } from '../src/roster/lifecycle';

describe('restore messages', () => {
  it('RST-APP-01 no linked parents: says history is back and invites need re-issuing', () => {
    const m = restoreStudentNotice('Asha', 0); expect(m).toContain('Asha is back in your active list'); expect(m).toContain('create a new invite'); expect(m).not.toContain('connection');
  });
  it('RST-APP-02 linked parents: says how many connections are active again, singular and plural', () => {
    expect(restoreStudentNotice('Asha', 1)).toContain('1 parent connection is active'); expect(restoreStudentNotice('Asha', 2)).toContain('2 parent connections are active');
  });
  it('RST-APP-03 archive refusal explains the upcoming classes; restore refusal explains the name clash; other errors fall back', () => {
    expect(archiveBatchFailure('22023')).toContain('upcoming classes'); expect(restoreBatchFailure('23505')).toContain('same name');
    expect(archiveBatchFailure('XX000')).toBeNull(); expect(restoreBatchFailure(undefined)).toBeNull();
  });
});

describe('leave one batch', () => {
  const enrol = { starts_on: '2026-11-01', ends_on: null };
  it('END-APP-01 a valid date on or after the start is accepted', () => { expect(endDateProblem('2026-12-31', enrol, '2026-11-29')).toBeNull(); expect(endDateProblem('2026-11-01', enrol, '2026-11-29')).toBeNull(); });
  it('END-APP-02 empty, malformed and impossible dates are refused', () => {
    for (const bad of ['', '31-12-2026', '2026-02-30', '2026-13-01']) expect(endDateProblem(bad, enrol, '2026-11-29')).toMatch(/date/i);
  });
  it('END-APP-03 a date before the student joined the batch is refused', () => expect(endDateProblem('2026-10-31', enrol, '2026-11-29')).toContain('before'));
  it('END-APP-04 a date more than a year ahead is refused as a probable typo', () => expect(endDateProblem('2028-01-01', enrol, '2026-11-29')).toContain('year'));
  it('END-APP-05 message says "left" for a past date and "will leave" for a future date', () => {
    expect(leaveMessage('Clay', 'Asha', '2026-11-20', '2026-11-29')).toBe('Asha left Clay on 2026-11-20. Earlier attendance is kept.');
    expect(leaveMessage('Clay', 'Asha', '2026-12-20', '2026-11-29')).toBe('Asha will leave Clay after 2026-12-20. Other batches are not affected.');
  });
});
