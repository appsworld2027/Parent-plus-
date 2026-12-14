// V4P-W0-08, V4P-W0-13: requirements 5.01–5.04 (concept board numbers 3 / 9 / 39 / 468).
import { describe, expect, it } from 'vitest';
import { coachingGlance } from '../../src/insights';
import { ananya, arjun, batch, NOW, session, TZ, weekly } from './fixtures';

describe('coachingGlance', () => {
  it('reproduces the concept numbers for Ananya (5.01, 5.02, 5.03, 5.04)', () => {
    const g = coachingGlance({ batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ });
    expect(g).toMatchObject({ batches: 3, weeklySessions: 9, weeklyHours: 9, monthlyAverageSessions: 39, annualHours: 468 });
    expect(g.perDay).toEqual([0, 3, 0, 3, 0, 3, 0]);
  });
  it('mixed durations: Arjun 45 + 60 minutes, twice a week', () => {
    const g = coachingGlance({ batches: arjun.batches, sessions: arjun.sessions, now: NOW, timezone: TZ });
    expect(g).toMatchObject({ batches: 2, weeklySessions: 4, weeklyHours: 3.5, monthlyAverageSessions: 17, annualHours: 182 });
  });
  it('compares batches (5.06 data)', () => {
    const g = coachingGlance({ batches: arjun.batches, sessions: arjun.sessions, now: NOW, timezone: TZ });
    expect(g.byBatch).toEqual([
      { batchId: 'g1', name: 'Tumble Tots Gym', perWeek: 2, minutes: 45, days: ['Tuesday', 'Thursday'], time: '16:00' },
      { batchId: 'g2', name: 'Gymnastics Beginners', perWeek: 2, minutes: 60, days: ['Tuesday', 'Thursday'], time: '17:30' },
    ]);
  });
  it('annual hours use exact minutes, not the rounded weekly figure (review note)', () => {
    const sessions = [...weekly('s', [1, 3, 5], '10:00', 25)];
    const g = coachingGlance({ batches: [batch('s', 'Short')], sessions, now: NOW, timezone: TZ });
    expect(g).toMatchObject({ weeklyHours: 1.3, annualHours: 65 });
  });
  it('no sessions → zeros, no crash (V4P-W0-13)', () => {
    expect(coachingGlance({ batches: [], sessions: [], now: NOW, timezone: TZ })).toMatchObject({ batches: 0, weeklySessions: 0, weeklyHours: 0, monthlyAverageSessions: 0, annualHours: 0 });
  });
  it('archived batches and cancelled sessions are excluded', () => {
    const sessions = ananya.sessions.map(s => s.batch_id === 'a3' ? { ...s, status: 'cancelled' as const } : s);
    const g = coachingGlance({ batches: [...ananya.batches, batch('old', 'Old', '2026-01-01T00:00:00Z')], sessions, now: NOW, timezone: TZ });
    expect(g).toMatchObject({ batches: 3, weeklySessions: 6 });
  });
  it('a single one-off class counts once per week', () => {
    const g = coachingGlance({ batches: [batch('o', 'Trial')], sessions: [session('o', '2026-12-16', '10:00', 60)], now: NOW, timezone: TZ });
    expect(g).toMatchObject({ weeklySessions: 1, weeklyHours: 1 });
  });
  it('past sessions are ignored', () => {
    const g = coachingGlance({ batches: [batch('o', 'Old')], sessions: [session('o', '2026-12-01', '10:00')], now: NOW, timezone: TZ });
    expect(g.weeklySessions).toBe(0);
  });
});
