// S-15 v4 repeat control (P97, option C by P28): day chips, start and end time, "Starting from" and "Generate up to".
// The planner expands every chosen weekday between the two dates, then skips holidays and existing classes exactly as before.
import { describe, expect, it } from 'vitest';
import { MAX_SPAN_DAYS, planWeekdays, weekdayKey, type WeekdayInput } from '../src/classes/repeat';

const TZ = 'Asia/Kolkata';
let n = 0; const ctx = (over: Record<string, unknown> = {}) => ({ timezone: TZ, existing: [] as { batch_id: string; starts_at: string }[], newId: () => `id${++n}`, ...over });
const base: WeekdayInput = { batch: 'b1', days: [6], from: '2026-12-05', until: '2027-01-23', startTime: '17:00', endTime: '18:00', room: 'Studio 1' };

describe('planWeekdays (v4 day chips)', () => {
  it('one Saturday chip from 12-05 up to 01-23 gives the S-15 six dates and the two skip reasons', () => {
    const r = planWeekdays(base, ctx({ existing: [{ batch_id: 'b1', starts_at: '2026-12-12T11:30:00.000Z' }], holidayDates: ['2026-12-26'] }));
    expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.items.map(i => i.date)).toEqual(['2026-12-05', '2026-12-19', '2027-01-02', '2027-01-09', '2027-01-16', '2027-01-23']);
    expect(r.skipped.map(s => [s.date, s.reason])).toEqual([['2026-12-12', 'already scheduled'], ['2026-12-26', 'holiday']]);
    expect(r.items.every(i => i.draft.startTime === '17:00' && i.draft.endTime === '18:00' && i.draft.batch === 'b1')).toBe(true);
  });
  it('Tue and Thu chips give every Tuesday and Thursday in date order, ends included', () => {
    const r = planWeekdays({ ...base, days: [4, 2], from: '2026-12-01', until: '2026-12-10' }, ctx());
    expect(r.ok && r.items.map(i => i.date)).toEqual(['2026-12-01', '2026-12-03', '2026-12-08', '2026-12-10']);
  });
  it('a range with no chosen weekday in it plans nothing (empty, not an error)', () => {
    const r = planWeekdays({ ...base, days: [1], from: '2026-12-05', until: '2026-12-06' }, ctx());
    expect(r.ok && r.items.length).toBe(0);
  });
  it('refuses: no day, a bad day, bad dates, end before start, Generate up to before Starting from, more than 12 weeks', () => {
    const refused: [Partial<WeekdayInput>, string][] = [
      [{ days: [] }, 'Pick at least one day.'],
      [{ days: [7] }, 'Pick at least one day.'],
      [{ from: '2026-02-30' }, 'Enter the start date as YYYY-MM-DD.'],
      [{ until: '31-12-2026' }, 'Enter the Generate up to date as YYYY-MM-DD.'],
      [{ endTime: '17:00' }, 'Class end must be after its start.'],
      [{ until: '2026-12-04' }, 'Generate up to must be on or after the start date.'],
      [{ until: '2027-02-27' }, 'Choose a Generate up to date within 12 weeks of the start.'],
    ];
    for (const [over, reason] of refused) expect(planWeekdays({ ...base, ...over }, ctx()), JSON.stringify(over)).toEqual({ ok: false, reason });
  });
  it('boundary: Generate up to equal to Starting from is one day; the last allowed day is 12 weeks minus one day', () => {
    expect(MAX_SPAN_DAYS).toBe(83);
    const one = planWeekdays({ ...base, until: '2026-12-05' }, ctx()); expect(one.ok && one.items.length).toBe(1);
    const last = planWeekdays({ ...base, until: '2027-02-26' }, ctx()); expect(last.ok && last.items.length).toBe(12);
  });
  it('the preview key changes with the days, so changing a chip makes an old preview stale', () => {
    expect(weekdayKey(base)).not.toBe(weekdayKey({ ...base, days: [6, 2] }));
    expect(weekdayKey({ ...base, days: [2, 6] })).toBe(weekdayKey({ ...base, days: [6, 2] }));
  });
});
