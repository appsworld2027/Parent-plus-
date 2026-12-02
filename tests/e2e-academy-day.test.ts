import { afterEach, describe, expect, it, vi } from 'vitest';
import { academyDay, academyMonthStart, addDaysTo, testNow } from '../e2e/support/academyDay';
// DEBT-16: e2e specs must compute 'today' in the academy timezone (Asia/Kolkata), not UTC, or they break between 18:30 and 24:00 UTC.
afterEach(() => { vi.useRealTimers(); delete process.env.E2E_NOW; });
describe('academy day for e2e fixtures (DEBT-16)', () => {
  it('DAY-01 at 19:00 UTC the academy day is already the next day, while the UTC slice is not', () => {
    const t = new Date('2026-11-30T19:00:00Z');
    expect(t.toISOString().slice(0, 10)).toBe('2026-11-30'); // the old expression
    expect(academyDay(t)).toBe('2026-12-01');
  });
  it('DAY-02 the boundary flips exactly at 18:30 UTC', () => {
    expect(academyDay(new Date('2026-11-30T18:29:59Z'))).toBe('2026-11-30');
    expect(academyDay(new Date('2026-11-30T18:30:00Z'))).toBe('2026-12-01');
  });
  it('DAY-03 the month start follows the academy day across a month boundary and a year boundary', () => {
    expect(academyMonthStart(new Date('2026-11-30T19:00:00Z'))).toBe('2026-12-01');
    expect(academyMonthStart(new Date('2026-12-31T19:00:00Z'))).toBe('2027-01-01');
  });
  it('DAY-04 addDaysTo moves a YYYY-MM-DD day, negative and over month ends, without timezone drift', () => {
    expect(addDaysTo('2026-12-01', -3)).toBe('2026-11-28');
    expect(addDaysTo('2026-12-30', 5)).toBe('2027-01-04');
  });
  it('DAY-05 testNow follows E2E_NOW when set (to replay a late-evening run) and the real clock otherwise', () => {
    process.env.E2E_NOW = '2026-11-30T19:00:00Z';
    expect(testNow().toISOString()).toBe('2026-11-30T19:00:00.000Z');
    delete process.env.E2E_NOW;
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-02T19:00:00Z'));
    expect(testNow().toISOString()).toBe('2026-12-02T19:00:00.000Z');
  });
  it('DAY-06 an invalid E2E_NOW fails loudly instead of silently using the real clock', () => {
    process.env.E2E_NOW = 'not-a-date';
    expect(() => testNow()).toThrow(/E2E_NOW/);
  });
});
