// Growth Engine (module 25) free windows, requirement 6.01. Fictional fixtures only.
import { describe, expect, it } from 'vitest';
import { freeWindows, FREE_WINDOW_LABEL } from '../../src/possibilities';
import { ananya, batch, NOW, session, TZ, weekly } from './fixtures';

const sched = (batches: ReturnType<typeof batch>[], sessions: ReturnType<typeof session>[]) => ({ batches, sessions, now: NOW, timezone: TZ });

describe('6.01 unscheduled windows', () => {
  it('lists blocks of 60+ minutes between 07:00 and 20:00 with no class, Monday first', () => {
    const w = freeWindows(sched(ananya.batches, ananya.sessions));
    expect(w.slice(0, 3)).toEqual([
      { day: 'Monday', from: '07:00', to: '16:00', minutes: 540, weekend: false },
      { day: 'Monday', from: '19:00', to: '20:00', minutes: 60, weekend: false },
      { day: 'Tuesday', from: '07:00', to: '20:00', minutes: 780, weekend: false },
    ]);
    expect(w.filter(x => x.weekend).map(x => x.day)).toEqual(['Saturday', 'Sunday']);
    expect(w).toHaveLength(10);
  });
  it('is labelled honestly: free in Coach Plus, never "available"', () => {
    expect(FREE_WINDOW_LABEL).toBe('Free in Coach Plus (you may be busy)');
    expect(FREE_WINDOW_LABEL.toLowerCase()).not.toContain('availab');
  });
  it('drops gaps under 60 minutes and clips classes that cross 07:00 or 20:00', () => {
    const b = [batch('x', 'Early'), batch('y', 'Mid'), batch('z', 'Late')];
    const s = [...weekly('x', [2], '06:30', 60), ...weekly('y', [2], '08:29', 60), ...weekly('z', [2], '19:30', 60)];
    const tue = freeWindows(sched(b, s)).filter(x => x.day === 'Tuesday');
    // 07:30–08:29 is 59 minutes: not listed.
    expect(tue).toEqual([{ day: 'Tuesday', from: '09:29', to: '19:30', minutes: 601, weekend: false }]);
  });
  it('ignores archived batches and cancelled classes', () => {
    const b = [batch('x', 'Old', '2026-12-01T00:00:00Z'), batch('y', 'Live')];
    const s = [...weekly('x', [3], '10:00'), ...weekly('y', [3], '12:00').map(c => ({ ...c, status: 'cancelled' as const }))];
    expect(freeWindows(sched(b, s)).find(x => x.day === 'Wednesday')).toEqual({ day: 'Wednesday', from: '07:00', to: '20:00', minutes: 780, weekend: false });
  });
  it('an empty schedule leaves every day free (blank coach)', () => {
    const w = freeWindows(sched([], []));
    expect(w.map(x => x.day)).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
  });
  it('a day with classes from 07:00 to 20:00 has no window', () => {
    const b = [batch('x', 'All day')];
    const s = weekly('x', [4], '07:00', 13 * 60);
    expect(freeWindows(sched(b, s)).some(x => x.day === 'Thursday')).toBe(false);
  });
});
