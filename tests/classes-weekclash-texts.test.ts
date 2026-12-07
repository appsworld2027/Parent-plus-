// S-16 hook: exact My Week sentences and own private lessons (the My Week screen in src/today mounts these; P52 owns that folder).
import { describe, expect, it } from 'vitest';
import { ownSlotEvent, weekWarningTexts, type WeekEvent } from '../src/classes/weekClash';
const batch = (id: string, venue: string, s: string, e: string): WeekEvent => ({ id, academy: 'Fictional Arts', kind: 'batch', venue, startsAt: s, endsAt: e });
describe('week warning sentences', () => {
  it('a private lesson overlapping a batch is a clash naming the other place, on both items', () => {
    const own = ownSlotEvent({ id: 'x1', date: '2026-12-05', start: '17:30', end: '18:00', place: 'Fictional home visit' });
    const b = batch('1', 'Hall 1', '2026-12-05T11:30:00.000Z', '2026-12-05T12:30:00.000Z');
    expect(own.startsAt).toBe('2026-12-05T12:00:00.000Z');
    const t = weekWarningTexts([b, own]); expect(t.get('1')).toBe('Clash: overlaps Fictional home visit.'); expect(t.get('x1')).toBe('Clash: overlaps Hall 1.');
  });
  it('20 and 29 minutes between two places warn with the minutes, 30 does not', () => {
    const gap = (m: number) => weekWarningTexts([batch('1', 'Hall 1', '2026-12-05T11:30:00.000Z', '2026-12-05T12:30:00.000Z'), batch('2', 'Ground 2', new Date(Date.parse('2026-12-05T12:30:00.000Z') + m * 60000).toISOString(), new Date(Date.parse('2026-12-05T12:30:00.000Z') + m * 60000 + 3600000).toISOString())]);
    expect(gap(20).get('2')).toBe('Only 20 minutes to reach the next place.'); expect(gap(20).has('1')).toBe(false); /* v4: on the later item only */ expect(gap(29).get('2')).toBe('Only 29 minutes to reach the next place.'); expect(gap(30).size).toBe(0);
  });
  it('same place back to back is no warning', () => { expect(weekWarningTexts([batch('1', 'Hall 1', '2026-12-05T11:30:00.000Z', '2026-12-05T12:30:00.000Z'), batch('2', 'Hall 1', '2026-12-05T12:40:00.000Z', '2026-12-05T13:40:00.000Z')]).size).toBe(0); });
});
