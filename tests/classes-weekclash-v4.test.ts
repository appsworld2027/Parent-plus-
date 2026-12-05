// S-16 (G4 review P79): prototype v4 `myweek` puts the travel sentence only on the LATER item (the place you travel to), so a short gap reads once;
// a clash still marks both items. A display label (room or own place) names the other place instead of the internal venue key.
import { describe, expect, it } from 'vitest';
import { weekWarningTexts, type WeekEvent } from '../src/classes/weekClash';
const ev = (id: string, venue: string, s: string, e: string, label?: string): WeekEvent => ({ id, academy: 'Fictional Arts', kind: 'batch', venue, startsAt: `2035-03-10T${s}:00.000Z`, endsAt: `2035-03-10T${e}:00.000Z`, ...(label ? { label } : {}) });

describe('S-16 v4 week warnings', () => {
  it('a 20-minute gap between two places warns once, on the later item only', () => {
    const t = weekWarningTexts([ev('1', 'A, Arts studio', '11:30', '12:30'), ev('2', 'A, Sports ground', '12:50', '13:30')]);
    expect(t.get('2')).toBe('Only 20 minutes to reach the next place.'); expect(t.has('1')).toBe(false); expect(t.size).toBe(1);
  });
  it('a chain 29 then 30 minutes warns once (on the second item); exactly 30 does not', () => {
    const t = weekWarningTexts([ev('1', 'A, Arts', '11:30', '12:30'), ev('2', 'A, Sports', '12:59', '13:30'), ev('3', 'A, Third', '14:00', '14:30')]);
    expect([...t]).toEqual([['2', 'Only 29 minutes to reach the next place.']]);
  });
  it('coming from the same place (the latest earlier item is there) is no warning, even if another place ended a little earlier', () => {
    expect(weekWarningTexts([ev('1', 'A, Hall 1', '11:00', '11:45'), ev('2', 'A, Hall 2', '11:50', '11:58'), ev('3', 'A, Hall 2', '12:00', '12:30')]).has('3')).toBe(false);
  });
  it('a clash still marks both items, each naming the other place by its label when it has one', () => {
    const t = weekWarningTexts([ev('1', 'Fictional Test Academy, Fictional Arts studio', '11:30', '12:30', 'Fictional Arts studio'), { ...ev('x', 'Fictional home visit', '12:00', '12:30'), kind: 'private', academy: 'Private' }]);
    expect(t.get('1')).toBe('Clash: overlaps Fictional home visit.'); expect(t.get('x')).toBe('Clash: overlaps Fictional Arts studio.');
  });
  it('v4: an item reached after a short gap shows the gap even when a LATER item overlaps it (that later item carries the clash)', () => {
    const t = weekWarningTexts([ev('c', 'A, Room 1', '10:30', '11:30', 'Room 1'), { ...ev('p2', 'Hill School', '09:30', '10:10'), kind: 'private', academy: 'Private' }, { ...ev('p1', 'Lake Park', '11:00', '12:00'), kind: 'private', academy: 'Private' }]);
    expect(t.get('c')).toBe('Only 20 minutes to reach the next place.'); expect(t.get('p1')).toBe('Clash: overlaps Room 1.');
  });
  it('an item that both clashes and has a short gap shows the clash', () => {
    const t = weekWarningTexts([ev('1', 'A, Arts', '11:30', '12:30'), { ...ev('x', 'Home', '12:00', '12:30'), kind: 'private', academy: 'Private' }, ev('2', 'A, Sports', '12:40', '13:00')]);
    expect(t.get('x')).toBe('Clash: overlaps A, Arts.'); expect(t.get('1')).toBe('Clash: overlaps Home.'); expect(t.get('2')).toBe('Only 10 minutes to reach the next place.');
  });
});
