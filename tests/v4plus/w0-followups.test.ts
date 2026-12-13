// V4P-W1-01..03: follow-ups from the independent review of PR #438 (BUILD-PLAN "W0 review follow-ups"); decision D-V4P-14.
import { describe, expect, it } from 'vitest';
import { coachingGlance, scheduleObservations } from '../../src/insights';
import { derivePersona } from '../../src/persona';
import { ananya, batch, NOW, session, TZ, weekly } from './fixtures';

describe('admin role coach type (1.05, D-V4P-14)', () => {
  it('an admin works for someone else\'s academy, so is academy-employed even when the academy has staff', () => {
    expect(derivePersona({ batches: ananya.batches, role: 'admin', hasStaff: true }).coachType).toBe('academy_employed');
    expect(derivePersona({ batches: ananya.batches, role: 'admin' }).coachType).toBe('academy_employed');
  });
});

describe('fortnightly batch alternating weekdays', () => {
  // Saturday 19 Dec, Sunday 27 Dec, Saturday 2 Jan, Sunday 10 Jan at 10:00: one class a week on alternating days.
  const b = [batch('f', 'Weekend Sketching')];
  const sessions = ['2026-12-19', '2026-12-27', '2027-01-02', '2027-01-10'].map(d => session('f', d, '10:00', 60));
  it('counts as one class a week in the glance, not two', () => {
    const g = coachingGlance({ batches: b, sessions, now: NOW, timezone: TZ });
    expect(g.weeklySessions).toBe(1);
    expect(g.weeklyHours).toBe(1);
    expect(g.annualHours).toBe(52);
    expect(g.byBatch[0].perWeek).toBe(1);
  });
  it('a weekly batch is unchanged (Ananya still 9 a week, 468 h a year)', () => {
    const g = coachingGlance({ batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ });
    expect([g.weeklySessions, g.weeklyHours, g.annualHours]).toEqual([9, 9, 468]);
  });
  it('gets no "1 and 6 days apart" rhythm observation', () => {
    const obs = scheduleObservations({ batches: b, sessions, holidays: [], now: NOW, timezone: TZ });
    expect(obs.filter(o => o.kind === 'rhythm')).toEqual([]);
  });
});

describe('holiday conflicts look 90 days ahead', () => {
  const b = [batch('h', 'Little Strokes')];
  // Weekly Monday classes for 13 weeks; Republic Day (Tue 26 Jan) is outside 28 days; a Monday holiday 15 Feb is ~63 days out.
  const sessions = weekly('h', [1], '16:00', 60, '2026-12-14', 91);
  it('names a holiday 63 days away', () => {
    const h = scheduleObservations({ batches: b, sessions, holidays: [{ on_date: '2027-02-15', name: 'Spring Fair' }], now: NOW, timezone: TZ }).filter(o => o.kind === 'holiday_conflict');
    expect(h).toHaveLength(1);
    expect(h[0].body).toContain('Spring Fair (Monday, 15 Feb)');
  });
  it('ignores a holiday beyond 90 days', () => {
    const far = weekly('h', [1], '16:00', 60, '2026-12-14', 120);
    const h = scheduleObservations({ batches: b, sessions: far, holidays: [{ on_date: '2027-03-29', name: 'Far Day' }], now: NOW, timezone: TZ }).filter(o => o.kind === 'holiday_conflict');
    expect(h).toEqual([]);
  });
});
