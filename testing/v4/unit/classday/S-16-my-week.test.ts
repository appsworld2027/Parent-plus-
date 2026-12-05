// S-16 My Week: a private lesson overlapping a batch is a clash; two places under 30 minutes apart warn; other academies show time and place only.
// Oracle: docs/product/coach-plus-pm-pack/05-scenarios.md S-16, CP-N1, and the v4 prototype `myweek` view (copy: "Clash: overlaps <place>." and "Only <n> minutes to reach the next place.").
// Seam used for the not-yet-built parts: buildWeek(academies, start, ownSlots?) and WeekItem.warning (exact prototype sentence). Fictional data only.
import { describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { buildWeek, type WeekAcademy } from '../../../../src/today/myWeek';
import type { ClassSession } from '../../../../src/classes/model';

const TZ = 'Asia/Kolkata';
const s = (id: string, batch: string, startIso: string, endIso: string, status: ClassSession['status'] = 'scheduled'): ClassSession =>
  ({ id, batch_id: batch, starts_at: startIso, ends_at: endIso, room: 'Hall 1', status, attendance_revision: 0 });
// Sat 2026-12-05. IST = UTC+5:30, so 17:00 IST = 11:30Z.
const at = (hhmmIst: string) => { const [h, m] = hhmmIst.split(':').map(Number); const mins = h * 60 + m - 330; const d = new Date(Date.UTC(2026, 11, 5, 0, 0) + mins * 60000); return d.toISOString(); };
const academy = (id: string, name: string, batches: Record<string, string>, sessions: ClassSession[], error = false): WeekAcademy => ({ id, name, timezone: TZ, batches, sessions, error });
const A = (sessions: ClassSession[]) => academy('a1', 'Fictional Arts', { b1: 'Clay Saturday' }, sessions);
const B = (sessions: ClassSession[]) => academy('a2', 'Fictional Sports', { c1: 'Cricket Nets' }, sessions);
const day = (w: ReturnType<typeof buildWeek>) => w.days.find(d => d.date === '2026-12-05')!;

describe('S-16 My Week clash and travel', () => {
  it('S-16 T1 a class in another academy overlapping a batch is a clash on both items', () => {
    const w = buildWeek([A([s('1', 'b1', at('17:00'), at('18:00'))]), B([s('2', 'c1', at('17:30'), at('18:30'))])], '2026-12-05');
    const items = day(w).items; expect(items.map(i => [i.academy, i.clash])).toEqual([['Fictional Arts', true], ['Fictional Sports', true]]);
  });
  it('S-16 T2 other academies show time and place only: an item has exactly these fields and no student, fee or note data', () => {
    const w = buildWeek([A([s('1', 'b1', at('17:00'), at('18:00'))])], '2026-12-05');
    expect(Object.keys(day(w).items[0]).sort()).toEqual(['academy', 'batch', 'cancelled', 'clash', 'date', 'id', 'time']);
    expect(JSON.stringify(w)).not.toMatch(/student|child|fee|paise|guardian|parent|note/i);
  });
  it('S-16 T3 a coach in two academies sees each separately, in time order, each tagged with its own academy', () => {
    const w = buildWeek([A([s('1', 'b1', at('17:00'), at('18:00'))]), B([s('2', 'c1', at('09:00'), at('10:00'))])], '2026-12-05');
    expect(day(w).items.map(i => [i.time, i.academy, i.batch])).toEqual([['09:00', 'Fictional Sports', 'Cricket Nets'], ['17:00', 'Fictional Arts', 'Clay Saturday']]);
  });
  it('S-16 T4 a failed academy is named and the week never reads as empty', () => {
    const w = buildWeek([A([s('1', 'b1', at('17:00'), at('18:00'))]), academy('a2', 'Fictional Sports', {}, [], true)], '2026-12-05');
    expect(w.failed).toEqual(['Fictional Sports']); expect(w.empty).toBe(false);
    expect(buildWeek([academy('a2', 'Fictional Sports', {}, [], true)], '2026-12-05').empty).toBe(false);
  });
  it('S-16 T5 an all-day class overlaps any other class that day (clash), and a cancelled class never clashes', () => {
    const allDay = s('1', 'b1', '2026-12-04T18:30:00.000Z', '2026-12-05T18:30:00.000Z'); // 00:00 to 24:00 IST on 12-05
    const w = buildWeek([A([allDay]), B([s('2', 'c1', at('17:30'), at('18:30'))])], '2026-12-05');
    expect(day(w).items.every(i => i.clash)).toBe(true);
    const c = buildWeek([A([allDay]), B([s('2', 'c1', at('17:30'), at('18:30'), 'cancelled')])], '2026-12-05');
    expect(day(c).items.some(i => i.clash)).toBe(false);
  });
  it('S-16 T6 an empty week says so', () => { const w = buildWeek([A([])], '2026-12-05'); expect(w.empty).toBe(true); expect(w.message).toBe('No classes this week.'); });

  blocked('P42', 'S-16 T7 a private lesson of my own (17:30-18:00) overlapping the 17:00-18:00 batch shows on My Week and both are a clash', () => {
    const own = [{ id: 'x1', date: '2026-12-05', start: '17:30', end: '18:00', place: 'Fictional home visit' }];
    const w = (buildWeek as unknown as (a: WeekAcademy[], start: string, own?: unknown[]) => ReturnType<typeof buildWeek>)([A([s('1', 'b1', at('17:00'), at('18:00'))])], '2026-12-05', own);
    const items = day(w).items;
    expect(items.length, 'the private lesson must appear as its own item next to the batch').toBe(2);
    expect(items.every(i => i.clash)).toBe(true);
  }, 'V4');
  blocked('P42', 'S-16 T8 two places 20 minutes apart warn "Only 20 minutes to reach the next place."; exactly 30 minutes does not', () => {
    const week = (gapMin: number) => {
      const start = new Date(Date.parse(at('18:00')) + gapMin * 60000).toISOString(), end2 = new Date(Date.parse(start) + 3600000).toISOString();
      return JSON.stringify(buildWeek([A([s('1', 'b1', at('17:00'), at('18:00'))]), B([s('2', 'c1', start, end2)])], '2026-12-05'));
    };
    expect(week(20)).toContain('Only 20 minutes to reach the next place.');
    expect(week(29)).toContain('Only 29 minutes to reach the next place.');
    expect(week(30)).not.toMatch(/minutes to reach/);
  }, 'V4');
  blocked('P42', 'S-16 T9 the clash message names the other place: "Clash: overlaps <place>."', () => {
    const w = buildWeek([A([s('1', 'b1', at('17:00'), at('18:00'))]), B([s('2', 'c1', at('17:30'), at('18:30'))])], '2026-12-05');
    expect(JSON.stringify(w)).toMatch(/Clash: overlaps /);
  }, 'V4');
});
