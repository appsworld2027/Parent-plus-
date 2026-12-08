// P121 (7 Dec 2026): G6 finding F3 in the app's mirror of the seat rules (src/trials/seats.ts). The database is the authority
// (supabase/candidates/202612070700_trial_confirmed_hold.sql); the screen must not show a confirmed seat as free. Fictional data.
import { describe, expect, it } from 'vitest';
import { holdLabel, seatTaken, seatsFree } from '../src/trials/seats';

const now = new Date('2026-12-07T12:00:00Z');
const late = '2026-12-07T11:00:00Z'; const live = '2026-12-08T10:00:00Z';
describe('F3 a family-confirmed trial keeps its seat in the app too', () => {
  it('a confirmed accepted request past 48 hours still takes a seat', () => {
    expect(seatTaken({ status: 'accepted', hold_expires_at: late, family_reply: 'accepted' }, now)).toBe(true);
    expect(seatsFree(1, 0, [{ status: 'accepted', hold_expires_at: late, family_reply: 'accepted' }], now)).toBe(0);
  });
  it('a confirmed offered waitlisted request past 48 hours still takes a seat', () => {
    expect(seatTaken({ status: 'waitlisted', hold_expires_at: late, family_reply: 'accepted' }, now)).toBe(true);
  });
  it('an unanswered hold past 48 hours does not (unchanged)', () => {
    expect(seatTaken({ status: 'accepted', hold_expires_at: late, family_reply: null }, now)).toBe(false);
    expect(seatsFree(1, 0, [{ status: 'accepted', hold_expires_at: late }], now)).toBe(1);
  });
  it('closed requests never take a seat, even if the family had confirmed', () => {
    for (const status of ['enrolled', 'declined', 'cancelled', 'expired'] as const) expect(seatTaken({ status, hold_expires_at: live, family_reply: 'accepted' }, now)).toBe(false);
  });
  it('the label says the seat is kept, not a countdown, once the family confirmed', () => {
    expect(holdLabel({ status: 'accepted', hold_expires_at: late, family_reply: 'accepted' }, now)).toBe('Seat kept: the family confirmed. Enrol or cancel to free it.');
    expect(holdLabel({ status: 'accepted', hold_expires_at: live, family_reply: 'accepted' }, now)).toBe('Seat kept: the family confirmed. Enrol or cancel to free it.');
    expect(holdLabel({ status: 'accepted', hold_expires_at: live, family_reply: null }, now)).toBe('Seat held for 22h 0m');
    expect(holdLabel({ status: 'accepted', hold_expires_at: late, family_reply: null }, now)).toBeNull();
  });
});
