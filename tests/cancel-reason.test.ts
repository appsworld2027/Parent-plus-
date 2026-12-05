// P5-6 cancel with reason and affected-families confirmation (gap 5.2-F1). Scenarios CAN-APP-*.
import { describe, expect, it } from 'vitest';
import { cancelNote, cancelProblem, affectedFamiliesText, CANCEL_REASON_MAX } from '../src/classes/cancel';
import { changeNotice } from '../src/classes/scheduleNotice';

describe('cancel rules', () => {
  it('CAN-APP-01 a reason of 3-300 characters is required', () => {
    expect(cancelProblem('')).toMatch(/reason/i); expect(cancelProblem(' ab ')).toMatch(/reason/i); expect(CANCEL_REASON_MAX).toBe(300);
    expect(cancelProblem('x'.repeat(301))).toContain('300'); expect(cancelProblem('Coach unwell')).toBeNull(); expect(cancelProblem('x'.repeat(300))).toBeNull();
  });
  it('CAN-APP-02 the confirmation says how many enrolled students\' families are affected, singular, plural and none', () => {
    expect(affectedFamiliesText(0)).toContain('No students are enrolled'); expect(affectedFamiliesText(1)).toContain('1 enrolled student');
    expect(affectedFamiliesText(12)).toContain('12 enrolled students'); expect(affectedFamiliesText(12)).toContain('connected');
  });
  it('CAN-APP-03 the family notice carries the reason', () => {
    const before = { id: 'c', batch_id: 'b', starts_at: '2099-01-01T10:00:00.000Z', ends_at: '2099-01-01T11:00:00.000Z', room: '', status: 'scheduled', attendance_revision: 0 } as never;
    const after = { id: 'c', batch: 'b', startDate: '2099-01-01', startTime: '15:30', endDate: '2099-01-01', endTime: '16:30', room: '', status: 'cancelled' } as never;
    const n = changeNotice(before, after, 'Clay', '2099-01-01T10:00:00.000Z', 'Asia/Kolkata', new Date('2026-11-29T00:00:00Z'), cancelNote('Coach unavailable'));
    expect(n?.message).toContain('is cancelled.'); expect(n?.message).toContain('Reason: Coach unavailable');
  });
  it('CAN-APP-04 a very long reason is shortened in the notice only, never in what is saved', () => {
    const long = 'a'.repeat(300); expect(cancelNote(long).length).toBeLessThanOrEqual(200); expect(cancelNote(long).endsWith('…')).toBe(true); expect(cancelNote('  Rain  ')).toBe('Reason: Rain');
  });
});
