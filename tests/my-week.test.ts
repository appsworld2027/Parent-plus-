import { describe, expect, it } from 'vitest';
import { buildWeek, type WeekAcademy } from '../src/today/myWeek';
import type { ClassSession } from '../src/classes/model';
const tz = 'Asia/Kolkata';
const s = (id: string, batch: string, at: string, end: string, status: ClassSession['status'] = 'scheduled'): ClassSession =>
  ({ id, batch_id: batch, starts_at: at, ends_at: end, room: '', status, attendance_revision: 0 });
const a1: WeekAcademy = { id: 'a1', name: 'Fictional Arts', timezone: tz, batches: { b1: 'Clay Club' }, sessions: [s('1', 'b1', '2026-12-02T11:30:00Z', '2026-12-02T12:30:00Z')], error: false };
const a2: WeekAcademy = { id: 'a2', name: 'Fictional Sports', timezone: tz, batches: { c1: 'Cricket' }, sessions: [s('2', 'c1', '2026-12-02T12:00:00Z', '2026-12-02T13:00:00Z'), s('3', 'c1', '2026-12-03T05:00:00Z', '2026-12-03T06:00:00Z', 'cancelled')], error: false };
describe('My Week across academies (MW-01..06)', () => {
  it('MW-01 seven days from the start, sorted, tagged by academy', () => {
    const w = buildWeek([a1], '2026-12-02'); expect(w.days).toHaveLength(7); expect(w.days[0].date).toBe('2026-12-02');
    expect(w.days[0].items[0]).toMatchObject({ academy: 'Fictional Arts', batch: 'Clay Club', time: '17:00' });
  });
  it('MW-02 overlapping classes in two academies are flagged as a clash, not merged', () => {
    const w = buildWeek([a1, a2], '2026-12-02'); const items = w.days[0].items;
    expect(items).toHaveLength(2); expect(items.every(i => i.clash)).toBe(true); expect(new Set(items.map(i => i.academy)).size).toBe(2);
  });
  it('MW-02 back-to-back classes are not a clash', () => {
    const b: WeekAcademy = { ...a2, sessions: [s('9', 'c1', '2026-12-02T12:30:00Z', '2026-12-02T13:30:00Z')] };
    expect(buildWeek([a1, b], '2026-12-02').days[0].items.some(i => i.clash)).toBe(false);
  });
  it('MW-02 overlap inside one academy is not a cross-academy clash', () => {
    const same: WeekAcademy = { ...a1, sessions: [...a1.sessions, s('7', 'b1', '2026-12-02T12:00:00Z', '2026-12-02T13:00:00Z')] };
    expect(buildWeek([same], '2026-12-02').days[0].items.some(i => i.clash)).toBe(false);
  });
  it('MW-02 a cancelled class never clashes', () => {
    const c: WeekAcademy = { ...a2, sessions: [s('8', 'c1', '2026-12-02T12:00:00Z', '2026-12-02T13:00:00Z', 'cancelled')] };
    expect(buildWeek([a1, c], '2026-12-02').days[0].items.some(i => i.clash)).toBe(false);
  });
  it('MW-03 cancelled classes are shown as cancelled', () => expect(buildWeek([a2], '2026-12-02').days[1].items[0].cancelled).toBe(true));
  it('MW-04 a failed academy is flagged and the others still show', () => {
    const w = buildWeek([a1, { ...a2, sessions: [], error: true }], '2026-12-02');
    expect(w.failed).toEqual(['Fictional Sports']); expect(w.days[0].items).toHaveLength(1); expect(w.empty).toBe(false);
  });
  it('MW-04 a failure never reads as an empty week', () => expect(buildWeek([{ ...a1, sessions: [], error: true }], '2026-12-02').empty).toBe(false));
  it('MW-05/privacy items carry no student, fee or note fields', () =>
    expect(Object.keys(buildWeek([a1], '2026-12-02').days[0].items[0]).sort()).toEqual(['academy', 'batch', 'cancelled', 'clash', 'date', 'id', 'time']));
  it('MW-06 empty week', () => { const w = buildWeek([a1], '2027-01-10'); expect(w.empty).toBe(true); expect(w.message).toBe('No classes this week.'); });
  it('classes outside the 7 days are excluded', () => expect(buildWeek([a1], '2026-12-03').days.flatMap(d => d.items)).toHaveLength(0));
});

// L1 Today parity (v4): My week shows a readable day, never the raw ISO date.
import { weekDayLabel } from '../src/today/myWeek';
describe('weekDayLabel', () => {
  it('formats a calendar date as "Mon 30 Nov"', () => { expect(weekDayLabel('2026-11-30')).toBe('Mon 30 Nov'); expect(weekDayLabel('2026-12-05')).toBe('Sat 5 Dec'); });
  it('a malformed date is shown as given rather than "Invalid Date"', () => { expect(weekDayLabel('soon')).toBe('soon'); });
});

// L1 Today row: counts the warned classes of one day from the sentences the week already carries (no extra data read).
import { warningsOn } from '../src/today/myWeek';
describe('warningsOn', () => {
  const day = (warnings: (string | undefined)[]) => ({ days: [{ date: '2026-12-02', items: warnings.map((w, i) => ({ id: `i${i}`, academy: 'A', batch: 'B', date: '2026-12-02', time: '17:00', cancelled: false, clash: false, ...(w ? { warning: w } : {}) })) }], failed: [], empty: false, message: '' });
  it('splits clash from travel sentences, ignores unwarned classes, other days and a missing week', () => {
    expect(warningsOn(day(['Clash: overlaps Hall B.', 'Only 20 minutes to reach the next place.', undefined]), '2026-12-02')).toEqual({ clash: 1, travel: 1 });
    expect(warningsOn(day(['Clash: overlaps Hall B.']), '2026-12-09')).toEqual({ clash: 0, travel: 0 });
    expect(warningsOn(null, '2026-12-02')).toEqual({ clash: 0, travel: 0 });
  });
});
