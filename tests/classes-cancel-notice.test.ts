// S-33 / S-34 (v4 prototype `class` and `unwell`): a cancel sends nothing; the coach sends the notice when ready. Pure rules.
import { describe, expect, it } from 'vitest';
import { NOT_TOLD, QUEUED_ONCE, noticeHeld, sendNoticeLabel, UNWELL_DONE } from '../src/classes/cancelNotice';
import { affectedFamiliesText } from '../src/classes/cancel';
import type { ClassSession } from '../src/classes/model';

const base: ClassSession = { id: 'c1', batch_id: 'b1', starts_at: '2099-01-03T11:30:00.000Z', ends_at: '2099-01-03T12:30:00.000Z', room: 'Room 1', status: 'cancelled', attendance_revision: 0, cancel_reason: 'Heavy rain' };
describe('cancel notice waits for the coach', () => {
  it('uses the prototype sentences', () => {
    expect(NOT_TOLD).toBe('Families have not been told about this change.');
    expect(QUEUED_ONCE).toMatch(/^In-app notice queued once for connected guardians\./);
    expect(sendNoticeLabel(3)).toBe('Send notice to 3 families');
    expect(sendNoticeLabel(1)).toBe('Send notice to 1 family');
    expect(UNWELL_DONE(2)).toBe('2 classes cancelled. No message went out: send each notice yourself below.');
    expect(UNWELL_DONE(1)).toContain('1 class cancelled');
  });
  it('a cancelled class is held until sent: stored not_sent, or cancelled in this session; sent or restored is not held', () => {
    expect(noticeHeld({ ...base, notice_state: 'not_sent' }, new Set(), new Set())).toBe(true);
    expect(noticeHeld({ ...base, notice_state: undefined }, new Set(['c1']), new Set())).toBe(true);
    expect(noticeHeld({ ...base, notice_state: undefined }, new Set(), new Set())).toBe(false);
    expect(noticeHeld({ ...base, notice_state: 'not_sent' }, new Set(), new Set(['c1']))).toBe(false);
    expect(noticeHeld({ ...base, notice_state: 'sent' }, new Set(['c1']), new Set())).toBe(false);
    expect(noticeHeld({ ...base, status: 'scheduled', notice_state: 'none' }, new Set(['c1']), new Set())).toBe(false);
  });
  it('the cancel confirmation promises nothing is sent at cancel time', () => {
    expect(affectedFamiliesText(2)).toContain('Nothing is sent until you choose to notify.');
    expect(affectedFamiliesText(2)).not.toMatch(/told right away/);
  });
});
