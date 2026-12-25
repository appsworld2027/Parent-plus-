// W2.15: localParts (src/classes/model.ts) reuses one Intl.DateTimeFormat per time zone. The result must be unchanged.
import { describe, expect, it, vi } from 'vitest';
import { localParts } from '../../src/classes/model';

function reference(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(iso));
  const get = (t: string) => parts.find(p => p.type === t)!.value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}

const ZONES = ['Asia/Kolkata', 'UTC', 'America/New_York', 'Europe/London', 'Australia/Adelaide', 'Asia/Kathmandu'];
const INSTANTS = ['2026-12-14T03:30:00Z', '2026-12-31T18:29:59Z', '2026-12-31T18:30:00Z', '2026-03-08T06:59:00Z', '2026-03-08T07:00:00Z',
  '2026-10-25T00:59:00Z', '2026-10-25T01:00:00Z', '2027-02-28T23:45:00Z', '2026-06-21T12:00:00.000Z'];

describe('localParts with a cached formatter', () => {
  it.each(ZONES)('gives the same date and time as a fresh formatter in %s (midnight, DST edges, year end)', zone => {
    for (const iso of INSTANTS) expect(localParts(iso, zone)).toEqual(reference(iso, zone));
  });
  it('alternating time zones never leak one zone into another', () => {
    for (let i = 0; i < 3; i++) for (const zone of ZONES) expect(localParts(INSTANTS[0], zone)).toEqual(reference(INSTANTS[0], zone));
  });
  it('an unknown time zone still throws, every time (nothing bad is cached)', () => {
    expect(() => localParts(INSTANTS[0], 'Not/AZone')).toThrow(RangeError);
    expect(() => localParts(INSTANTS[0], 'Not/AZone')).toThrow(RangeError);
  });
  it('midnight is 00, never 24 (hourCycle h23)', () => {
    expect(localParts('2026-12-13T18:30:00Z', 'Asia/Kolkata')).toEqual({ date: '2026-12-14', time: '00:00' });
  });
  it('the same moment is worked out once: a screen asks for the same class hundreds of times', () => {
    const work = vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts');
    try {
      const at = '2026-11-03T10:15:00Z'; localParts(at, 'Asia/Kolkata'); const before = work.mock.calls.length;
      for (let i = 0; i < 50; i++) localParts(at, 'Asia/Kolkata');
      expect(work.mock.calls.length).toBe(before);
    } finally { work.mockRestore(); }
  });
  it('an answer that a caller changes does not change the next one', () => {
    const at = '2026-11-04T10:15:00Z', mine = localParts(at, 'Asia/Kolkata'); mine.date = 'x';
    expect(localParts(at, 'Asia/Kolkata')).toEqual(reference(at, 'Asia/Kolkata'));
  });
  it('stays right after more moments than it keeps', () => {
    const at = (i: number) => new Date(Date.UTC(2026, 0, 1) + i * 3_660_000).toISOString();
    for (let i = 0; i < 5000; i++) localParts(at(i), 'Europe/London');
    for (const i of [0, 1, 2047, 2048, 4999]) for (const zone of ZONES) expect(localParts(at(i), zone)).toEqual(reference(at(i), zone));
  });
  it('a date that is none still throws, every time', () => {
    for (let i = 0; i < 2; i++) expect(() => localParts('no date', 'UTC')).toThrow(RangeError);
  });
});
