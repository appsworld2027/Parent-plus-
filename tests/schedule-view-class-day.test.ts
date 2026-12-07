// QA-DEF-2601 (S-17 Given): attendance opens on the class's local day (or later); a class shows Completed only once it has ended.
import { describe, expect, it } from 'vitest';
import { attendanceOpen, classChip } from '../src/classes/scheduleView';
const TZ = 'Asia/Kolkata';
const s = (starts: string, ends: string, over: object = {}) => ({ id: 'c', batch_id: 'b', starts_at: starts, ends_at: ends, room: '', status: 'scheduled', attendance_revision: 0, ...over }) as any;
describe('QA-DEF-2601 class-day rules', () => {
  const now = '2026-12-06T04:11:00Z'; // 09:41 India time
  it('a class 25 days ahead is not open for attendance', () => expect(attendanceOpen(s('2026-12-31T18:00:00Z', '2026-12-31T19:00:00Z'), now, TZ)).toBe(false));
  it('a class tomorrow (local) is not open, even when it is still "today" in UTC', () => expect(attendanceOpen(s('2026-12-06T19:00:00Z', '2026-12-06T20:00:00Z'), now, TZ)).toBe(false)); // 00:30 IST on 7 Dec
  it("today's 16:00 class is open before it starts; a past class is open", () => {
    expect(attendanceOpen(s('2026-12-06T10:30:00Z', '2026-12-06T11:30:00Z'), now, TZ)).toBe(true);
    expect(attendanceOpen(s('2026-11-30T10:30:00Z', '2026-11-30T11:30:00Z'), now, TZ)).toBe(true);
  });
  it('saved attendance shows Completed only after the class has ended', () => {
    const today = s('2026-12-06T10:30:00Z', '2026-12-06T11:30:00Z', { attendance_revision: 1 });
    expect(classChip(today, now)).toEqual({ label: 'Scheduled', tone: 'plain' });
    expect(classChip(today, '2026-12-06T11:30:00Z')).toEqual({ label: 'Completed', tone: 'good' });
    expect(classChip(s('2026-12-31T18:00:00Z', '2026-12-31T19:00:00Z', { attendance_revision: 1 }), now).label).toBe('Scheduled');
  });
  it('cancelled stays Cancelled and a hand-completed past class with nothing saved stays Not marked', () => {
    expect(classChip(s('2026-12-31T18:00:00Z', '2026-12-31T19:00:00Z', { status: 'cancelled' }), now).label).toBe('Cancelled');
    expect(classChip(s('2026-11-30T10:30:00Z', '2026-11-30T11:30:00Z', { status: 'completed' }), now).label).toBe('Not marked');
  });
});
