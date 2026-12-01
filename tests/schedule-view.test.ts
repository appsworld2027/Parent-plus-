import { describe, expect, it } from 'vitest';
import { OVERVIEW_CAP, classChip, classSubtitle, dateStrip, dayLabel, missingAttendance, weeklyRhythm } from '../src/classes/scheduleView';
import type { ClassSession } from '../src/classes/model';

const TZ = 'Asia/Kolkata';
const s = (id: string, batch: string, starts: string, over: Partial<ClassSession> = {}): ClassSession => ({
  id, batch_id: batch, starts_at: starts, ends_at: new Date(Date.parse(starts) + 3_600_000).toISOString(), room: 'Room 1', status: 'scheduled', attendance_revision: 0, ...over });

describe('SCH-V3 date strip and labels', () => {
  it('SCH-01 labels a day like the prototype', () => { expect(dayLabel('2026-12-01')).toBe('Tue, 1 Dec'); expect(dayLabel('2026-11-30')).toBe('Mon, 30 Nov'); });
  it('SCH-02 the strip has 14 consecutive days, starts two days before today and marks the selected day', () => {
    const strip = dateStrip('2026-12-01', '2026-12-01');
    expect(strip).toHaveLength(14); expect(strip[0].date).toBe('2026-11-29'); expect(strip[13].date).toBe('2026-12-12');
    expect(strip.filter(day => day.selected).map(day => day.date)).toEqual(['2026-12-01']);
  });
  it('SCH-03 a selected day outside the window is brought into the strip', () => {
    const strip = dateStrip('2026-12-01', '2099-01-01');
    expect(strip.map(day => day.date)).toContain('2099-01-01'); expect(strip.find(day => day.selected)?.date).toBe('2099-01-01');
  });
  it('SCH-04 month and year boundaries stay correct', () => { const strip = dateStrip('2026-12-31', '2026-12-31'); expect(strip.map(day => day.date)).toContain('2027-01-01'); });
});

describe('SCH-V3 class rows', () => {
  it('SCH-05 chip: completed after attendance, cancelled, otherwise scheduled', () => {
    expect(classChip(s('a', 'b', '2026-12-01T10:30:00Z'))).toEqual({ label: 'Scheduled', tone: 'plain' });
    expect(classChip(s('a', 'b', '2026-12-01T10:30:00Z', { attendance_revision: 2 }))).toEqual({ label: 'Completed', tone: 'good' });
    expect(classChip(s('a', 'b', '2026-12-01T10:30:00Z', { status: 'cancelled', attendance_revision: 2 }))).toEqual({ label: 'Cancelled', tone: 'bad' });
  });
  it('SCH-06 subtitle shows time range, room and child count (singular and plural, empty room)', () => {
    expect(classSubtitle(s('a', 'b', '2026-12-01T10:30:00Z'), TZ, 3)).toBe('16:00–17:00 · Room 1 · 3 children');
    expect(classSubtitle(s('a', 'b', '2026-12-01T10:30:00Z'), TZ, 1)).toBe('16:00–17:00 · Room 1 · 1 child');
    expect(classSubtitle(s('a', 'b', '2026-12-01T10:30:00Z', { room: '' }), TZ, 0)).toBe('16:00–17:00 · Location not set · 0 children');
  });
});

describe('SCH-V3 weekly rhythm and missing attendance', () => {
  const batches = [{ id: 'b1', name: 'Clay' }, { id: 'b2', name: 'Dance' }, { id: 'b3', name: 'Old', archived_at: '2026-01-01T00:00:00Z' }] as never[];
  const now = '2026-12-01T06:00:00Z';
  it('SCH-07 next scheduled class per active batch; none says so; archived batches and cancelled classes are skipped', () => {
    const rows = weeklyRhythm(batches, [
      s('1', 'b1', '2026-12-03T10:30:00Z'), s('2', 'b1', '2026-12-02T10:30:00Z', { status: 'cancelled' }), s('3', 'b1', '2026-11-30T10:30:00Z'), s('4', 'b3', '2026-12-02T10:30:00Z'),
    ], now, TZ);
    expect(rows).toEqual([{ batch: 'b1', name: 'Clay', next: 'Next: Thu, 3 Dec 16:00', date: '2026-12-03' }, { batch: 'b2', name: 'Dance', next: 'No upcoming class', date: null }]);
  });
  it('SCH-08 missing attendance: ended (earlier days, or ended already today), not cancelled, no save, oldest first; running, later and saved classes are not listed', () => {
    const rows = missingAttendance([
      s('old', 'b1', '2026-11-28T10:30:00Z'), s('older', 'b2', '2026-11-27T10:30:00Z'), s('saved', 'b1', '2026-11-29T10:30:00Z', { attendance_revision: 1 }),
      s('cx', 'b1', '2026-11-26T10:30:00Z', { status: 'cancelled' }), s('today', 'b1', '2026-12-01T05:00:00Z'), s('running', 'b1', '2026-12-01T05:30:00Z'), s('later', 'b1', '2026-12-01T10:30:00Z'),
    ], now, TZ);
    expect(rows.map(row => row.id)).toEqual(['older', 'old', 'today']);
  });
  it('SCH-09 empty input gives empty lists', () => { expect(missingAttendance([], now, TZ)).toEqual([]); expect(weeklyRhythm([], [], now, TZ)).toEqual([]); });
});

describe('SCH-V3 review fixes', () => {
  const now = '2026-12-01T06:00:00Z';
  it('SCH-13 a class marked completed with no attendance saved is Not marked on the chip and is in the missing list', () => {
    const row = s('c', 'b1', '2026-11-30T10:30:00Z', { status: 'completed' });
    expect(classChip(row)).toEqual({ label: 'Not marked', tone: 'bad' }); expect(missingAttendance([row], now, TZ).map(r => r.id)).toEqual(['c']);
    expect(classChip({ ...row, attendance_revision: 1 }).label).toBe('Completed'); expect(missingAttendance([{ ...row, attendance_revision: 1 }], now, TZ)).toEqual([]);
  });
  it('SCH-14 when the 500-row cap cut the list, Weekly rhythm never says No upcoming class', () => {
    const rows = weeklyRhythm([{ id: 'b2', name: 'Dance' }] as never[], [], now, TZ, true);
    expect(rows[0].next).not.toBe('No upcoming class'); expect(rows[0].next).toContain(String(OVERVIEW_CAP)); expect(rows[0].date).toBeNull();
    expect(weeklyRhythm([{ id: 'b2', name: 'Dance' }] as never[], [], now, TZ)[0].next).toBe('No upcoming class');
  });
});
