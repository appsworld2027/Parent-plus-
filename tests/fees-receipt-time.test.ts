// QA-DEF-2003: receipt and reversal times read as local academy time, never a raw ISO string.
import { describe, expect, it } from 'vitest';
import { recordedAtLabel } from '../src/fees/v3';

describe('recordedAtLabel (QA-DEF-2003)', () => {
  it('shows the academy-local day and time', () => {
    expect(recordedAtLabel('2026-12-06T04:14:45.578835+00:00', 'Asia/Kolkata')).toBe('Sun 6 Dec, 09:44');
  });
  it('crosses midnight in the academy timezone', () => {
    expect(recordedAtLabel('2026-12-06T20:00:00Z', 'Asia/Kolkata')).toBe('Mon 7 Dec, 01:30');
  });
  it('never returns a raw ISO string, and falls back to the date for an unreadable value', () => {
    expect(recordedAtLabel('2026-12-06T04:14:45Z', 'Asia/Kolkata')).not.toMatch(/\dT\d/);
    expect(recordedAtLabel('not a time', 'Asia/Kolkata')).toBe('not a time');
  });
});
