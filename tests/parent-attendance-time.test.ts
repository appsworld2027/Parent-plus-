// QA-DEF-2103 (S3, P117): parent attendance shows class times in the family time zone (default Asia/Kolkata), not UTC,
// and a class that already ended is never labelled "scheduled". Fictional data.
import { describe, expect, it } from 'vitest';
import { classTimeLabel, sessionLabel } from '../src/parent/attendanceTime';

describe('classTimeLabel', () => {
  it('shows the 08:24 IST class as 08:24 in Asia/Kolkata, not 02:54 UTC', () => {
    const label = classTimeLabel('2026-12-06T02:54:00Z', 'Asia/Kolkata');
    expect(label).toContain('08:24');
    expect(label).toContain('6 Dec');
    expect(label).not.toMatch(/UTC|02:54/);
  });
  it('a 23:30 UTC class is the next local day in India', () => expect(classTimeLabel('2026-12-06T23:30:00Z', 'Asia/Kolkata')).toContain('7 Dec'));
  it('an unknown time zone falls back to Asia/Kolkata instead of throwing', () => expect(classTimeLabel('2026-12-06T02:54:00Z', 'Not/AZone')).toContain('08:24'));
  it('a bad timestamp gives an honest placeholder', () => expect(classTimeLabel('not a date', 'Asia/Kolkata')).toBe('Time not available'));
});
describe('sessionLabel', () => {
  const now = new Date('2026-12-06T10:00:00Z');
  it('a scheduled class that already ended reads "held"', () => expect(sessionLabel('scheduled', '2026-12-06T03:54:00Z', now)).toBe('held'));
  it('a scheduled class still to come reads "upcoming"', () => expect(sessionLabel('scheduled', '2026-12-06T12:00:00Z', now)).toBe('upcoming'));
  it('a class that has begun reads "in progress" until it ends (QA-DEF-14021)', () => { const at = (starts: string) => sessionLabel('scheduled', '2026-12-06T10:30:00Z', now, starts); expect(at('2026-12-06T09:30:00Z')).toBe('in progress'); expect(at('2026-12-06T10:00:00Z')).toBe('in progress'); expect(at('2026-12-06T10:00:01Z')).toBe('upcoming'); });
  it('completed reads "held" and cancelled stays "cancelled"', () => {
    expect(sessionLabel('completed', '2026-12-06T03:54:00Z', now)).toBe('held');
    expect(sessionLabel('cancelled', '2026-12-06T03:54:00Z', now)).toBe('cancelled');
  });
});
