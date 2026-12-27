// One way to write a date on every V6 screen: "Mon, 21 Dec 2026", as in the prototype's top bar.
import { describe, expect, it } from 'vitest';
import { v6Date, v6Days, v6Moment } from '../src/ui/v6/dates';

describe('v6Date', () => {
  it('writes a moment as V6 does, on the academy’s own day', () => {
    expect(v6Date('2026-12-21T04:11:00Z', { timeZone: 'Asia/Kolkata' })).toBe('Mon, 21 Dec 2026');
    expect(v6Date(new Date('2026-12-20T20:00:00Z'), { timeZone: 'Asia/Kolkata' })).toBe('Mon, 21 Dec 2026');
    expect(v6Date('2026-12-20T20:00:00Z', { timeZone: 'America/New_York' })).toBe('Sun, 20 Dec 2026');
  });
  it('a day without a time is that day everywhere, never the one before', () => {
    for (const timeZone of ['Asia/Kolkata', 'America/New_York', 'Pacific/Kiritimati', undefined]) expect(v6Date('2026-01-05', { timeZone })).toBe('Mon, 5 Jan 2026');
  });
  it('September is Sep on every phone', () => { expect(v6Date('2026-09-07')).toBe('Mon, 7 Sep 2026'); });
  it('the year or the weekday can be left out', () => {
    expect(v6Date('2026-12-21', { year: false })).toBe('Mon, 21 Dec'); expect(v6Date('2026-12-21', { weekday: false })).toBe('21 Dec 2026');
  });
  it('nothing, or something that is not a date, writes nothing', () => {
    for (const bad of [null, undefined, '', 'soon', '2026-13-45', '2026-02-30', new Date(NaN)]) expect(v6Date(bad)).toBe('');
  });
  it('an unknown time zone does not break the screen', () => { expect(v6Date('2026-01-05', { timeZone: 'Nowhere/Here' })).toBe('Mon, 5 Jan 2026'); expect(v6Date('2026-01-05T12:00:00Z', { timeZone: 'Nowhere/Here' })).toBe('Mon, 5 Jan 2026'); });
  it('a class, fee or message time: the academy’s day and clock', () => {
    expect(v6Moment('2026-09-07T20:00:00Z', 'Asia/Kolkata')).toBe('Tue, 8 Sep, 01:30'); expect(v6Moment('not a time', 'Asia/Kolkata')).toBe('not a time');
  });
  it('days written as the database writes them become V6’s days, other words stay', () => { expect(v6Days('Paused from 2026-12-01 to 2026-12-09.')).toBe('Paused from Tue, 1 Dec 2026 to Wed, 9 Dec 2026.'); expect(v6Days('From 2026-02-30')).toBe('From 2026-02-30'); });
});
