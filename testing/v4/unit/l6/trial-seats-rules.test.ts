// V6 lane L6: app-side seat rules S-09, S-10, S-12 (database leg: testing/v4/db/l6/trial-seats.test.ts). Fictional data only.
import { describe, expect, it } from 'vitest';
import { holdLive, holdLeft, holdLabel, holdExpiresAt, seatsFree, nextWaitlisted, isClosed, sweepTrials, HOLD_HOURS } from '../../../../src/trials/seats';
const T0 = new Date('2026-12-05T10:00:00Z');
const row = (o: Record<string, unknown> = {}) => ({ id: 'r', status: 'accepted' as const, hold_expires_at: holdExpiresAt(T0), created_at: '2026-12-01T00:00:00Z', seat_offered_at: null, family_reply: null, ...o });
describe('S-09 seat hold 48h', () => {
  it('S-09 a hold lasts exactly 48 hours', () => { expect(HOLD_HOURS).toBe(48); expect(holdExpiresAt(T0)).toBe('2026-12-07T10:00:00.000Z'); });
  it('S-09 at 47h59m the hold is live, at exactly 48h and 48h01m it is not', () => {
    expect(holdLive(row(), new Date('2026-12-07T09:59:00Z'))).toBe(true);
    expect(holdLive(row(), new Date('2026-12-07T10:00:00Z'))).toBe(false); expect(holdLive(row(), new Date('2026-12-07T10:01:00Z'))).toBe(false);
  });
  it('S-09 label counts down; none once expired or when nothing is held', () => {
    expect(holdLeft(row(), new Date('2026-12-07T08:00:00Z'))).toEqual({ hours: 2, minutes: 0 }); expect(holdLabel(row(), T0)).toBe('Seat held for 48h 0m');
    expect(holdLabel(row(), new Date('2026-12-08T00:00:00Z'))).toBeNull(); expect(holdLabel(row({ status: 'requested' }), T0)).toBeNull();
  });
  it('S-09 one seat left: one live hold uses it; expired and declined holds return it; no limit means never full', () => {
    expect(seatsFree(8, 7, [], T0)).toBe(1); expect(seatsFree(8, 7, [row()], T0)).toBe(0);
    expect(seatsFree(8, 7, [row({ hold_expires_at: '2026-12-05T09:00:00Z' })], T0)).toBe(1); expect(seatsFree(8, 7, [row({ status: 'declined' })], T0)).toBe(1);
    expect(seatsFree(8, 9, [], T0)).toBe(0); expect(seatsFree(null, 99, [row()], T0)).toBeGreaterThan(1000);
  });
});
describe('S-10 closed requests are final', () => {
  it('S-10 declined, enrolled and expired are closed; requested, waitlisted, accepted are open', () => {
    for (const s of ['declined', 'enrolled', 'expired'] as const) expect(isClosed({ status: s })).toBe(true);
    for (const s of ['requested', 'waitlisted', 'accepted'] as const) expect(isClosed({ status: s })).toBe(false);
  });
  it('S-10 a sweep failure never throws and a missing client is false', async () => {
    expect(await sweepTrials(null, 'a')).toBe(false); expect(await sweepTrials({ rpc: async () => { throw new Error('x'); } }, 'a')).toBe(false);
    expect(await sweepTrials({ rpc: async () => ({ data: 1, error: null }) }, 'a')).toBe(true);
  });
});
describe('S-12 waitlist offers go to the oldest family, one at a time', () => {
  const w = (id: string, at: string, o: Record<string, unknown> = {}) => row({ id, status: 'waitlisted', created_at: at, hold_expires_at: null, ...o });
  it('S-12 oldest waiting family is next; later ones are not', () => { expect(nextWaitlisted([w('B', '2026-12-02T00:00:00Z'), w('A', '2026-12-01T00:00:00Z'), w('C', '2026-12-03T00:00:00Z')], T0)?.id).toBe('A'); });
  it('S-12 while an offer is open nobody else is next; after a decline, expiry or removal the next oldest is', () => {
    const open = w('A', '2026-12-01T00:00:00Z', { seat_offered_at: '2026-12-05T09:00:00Z', hold_expires_at: holdExpiresAt(T0) });
    expect(nextWaitlisted([open, w('B', '2026-12-02T00:00:00Z')], T0)).toBeNull();
    expect(nextWaitlisted([{ ...open, status: 'declined' as const }, w('B', '2026-12-02T00:00:00Z')], T0)?.id).toBe('B');
    expect(nextWaitlisted([{ ...open, hold_expires_at: '2026-12-05T09:30:00Z' }, w('B', '2026-12-02T00:00:00Z')], T0)?.id).toBe('B'); // offer lapsed, not yet swept: the database sweeps it first, so B is next
  });
  it('S-12 an empty waitlist gives nobody', () => { expect(nextWaitlisted([], T0)).toBeNull(); });
});
