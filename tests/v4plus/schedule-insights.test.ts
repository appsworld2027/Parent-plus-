// V4P-W0-09..13: requirements 4.01–4.06, 4.08, 4.09, 4.11. Facts only; free time is never "available".
import { describe, expect, it } from 'vitest';
import { scheduleObservations, type Observation } from '../../src/insights';
import { ananya, arjun, batch, neha, NOW, session, TZ } from './fixtures';

const run = (over: Partial<Parameters<typeof scheduleObservations>[0]> = {}) => scheduleObservations({
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], now: NOW, timezone: TZ,
  batchExpertise: { a1: 'drawing', a2: 'drawing', a3: 'drawing' }, ...over,
});
const kind = (obs: Observation[], k: Observation['kind']) => obs.filter(o => o.kind === k);

describe('Ananya (three back-to-back drawing batches)', () => {
  const obs = run();
  it('one summarised back-to-back observation (4.01)', () => {
    const b = kind(obs, 'back_to_back');
    expect(b).toHaveLength(1);
    expect(b[0].title).toBe('A little breathing room?');
    expect(b[0].body).toBe('Little Strokes 4 PM, Sketching Juniors 5 PM and Drawing Club 6 PM run back to back on Monday, Wednesday and Friday. Explore a short transition between classes.');
  });
  it('weekly load (4.03)', () => {
    expect(kind(obs, 'weekly_load')[0].body).toBe('9 classes and 9 hours a week, across 3 days.');
  });
  it('monthly variation explained (4.04): Jan 39, Feb 36, Mar 42', () => {
    const m = kind(obs, 'monthly_variation')[0];
    expect(m.title).toBe('Not every month looks the same.');
    expect(m.body).toBe('Your class count changes with the calendar: 39 in January, 36 in February and 42 in March, because some months have more of your class days.');
  });
  it('rhythm 2, 2 and 3 days (4.05)', () => {
    const r = kind(obs, 'rhythm');
    expect(r).toHaveLength(1);
    expect(r[0].body).toBe('Monday, Wednesday and Friday: your classes are 2, 2 and 3 days apart.');
  });
  it('preparation reuse (4.09)', () => {
    const p = kind(obs, 'prep_reuse')[0];
    expect(p.title).toBe('Prepare once. Adapt three times.');
    expect(p.body).toMatch(/similar skill levels, a common lesson framework could reduce preparation/);
  });
  it('no conflict or cancellation observation when there is none; only the national holiday (25 Dec) is flagged', () => {
    expect(kind(obs, 'conflict')).toEqual([]);
    // W2.16 (4.08): the fixture's Friday classes include 25 Dec, a fixed national holiday; no academy holiday is marked.
    expect(kind(obs, 'holiday_conflict').map(o => o.body)).toEqual([expect.stringContaining('Christmas Day (Friday, 25 Dec), a national holiday')]);
    expect(kind(obs, 'cancellation_impact')).toEqual([]);
  });
  it('never calls free time "available"', () => {
    expect(JSON.stringify(obs)).not.toMatch(/available/i);
  });
});

describe('other cases', () => {
  it('a gap of 10 minutes or more is not back to back', () => {
    expect(kind(scheduleObservations({ batches: arjun.batches, sessions: arjun.sessions, holidays: [], now: NOW, timezone: TZ }), 'back_to_back')).toEqual([]);
  });
  it('overlapping classes name both batches and the date (V4P-W0-10, 4.02)', () => {
    const sessions = [session('x', '2026-12-16', '16:00'), session('y', '2026-12-16', '16:30')];
    const c = kind(scheduleObservations({ batches: [batch('x', 'Clay'), batch('y', 'Art')], sessions, holidays: [], now: NOW, timezone: TZ }), 'conflict');
    expect(c).toHaveLength(1);
    expect(c[0].body).toBe('Clay and Art overlap on Wednesday, 16 Dec.');
  });
  it('one batch with two back-to-back classes on a day reads naturally (review defect 3)', () => {
    const sessions = [session('c', '2026-12-14', '16:00'), session('c', '2026-12-14', '17:00'), session('c', '2026-12-21', '16:00'), session('c', '2026-12-21', '17:00')];
    const b = kind(scheduleObservations({ batches: [batch('c', 'Clay')], sessions, holidays: [], now: NOW, timezone: TZ }), 'back_to_back');
    expect(b[0].body).toBe('Two Clay classes run back to back on Monday. Explore a short transition between classes.');
  });
  it('a daily batch has a plain rhythm sentence (review defect 4)', () => {
    const daily = [0, 1, 2, 3, 4, 5, 6];
    const sessions = Array.from({ length: 28 }, (_, i) => session('d', new Date(Date.parse('2026-12-14T12:00:00Z') + i * 86400000).toISOString().slice(0, 10), '07:00'));
    const r = kind(scheduleObservations({ batches: [batch('d', 'Sunrise yoga')], sessions, holidays: [], now: NOW, timezone: TZ }), 'rhythm');
    expect(r[0].body).toBe('You teach this batch every day.');
    expect(daily).toHaveLength(7);
  });
  it('a class on an academy holiday (V4P-W0-11, 4.08)', () => {
    const h = kind(run({ holidays: [{ on_date: '2026-12-25', name: 'Christmas' }] }), 'holiday_conflict');
    expect(h).toHaveLength(1);
    expect(h[0].body).toBe('3 classes fall on Christmas (Friday, 25 Dec). Decide whether to keep or move them.');
  });
  it('cancellation impact this month (V4P-W0-12, 4.06)', () => {
    const sessions = ananya.sessions.map(s => s.starts_at.startsWith('2026-12-16') ? { ...s, status: 'cancelled' as const } : s);
    const c = kind(run({ sessions }), 'cancellation_impact');
    expect(c[0].body).toBe('3 classes cancelled this month. 21 classes remain in December.');
  });
  it('one batch on one weekday: no back-to-back, prep reuse or rhythm; months still differ (4, 4, 5 Mondays)', () => {
    const obs = scheduleObservations({ batches: neha.batches, sessions: neha.sessions, holidays: [], now: NOW, timezone: TZ, batchExpertise: { n1: 'phonetics' } });
    expect(obs.map(o => o.kind).sort()).toEqual(['monthly_variation', 'weekly_load']);
    expect(kind(obs, 'weekly_load')[0].body).toBe('1 class and 1 hour a week, across 1 day.');
    expect(kind(obs, 'monthly_variation')[0].body).toMatch(/4 in January, 4 in February and 5 in March/);
  });
  it('no sessions → no observations (V4P-W0-13)', () => {
    expect(scheduleObservations({ batches: [], sessions: [], holidays: [], now: NOW, timezone: TZ })).toEqual([]);
  });
  it('is a pure function of its inputs (4.11)', () => {
    expect(run()).toEqual(run());
  });
});
