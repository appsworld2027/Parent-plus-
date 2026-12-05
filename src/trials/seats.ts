// V6 trial seats (lane L6; S-09, S-10, S-12). Pure rules mirroring supabase/candidates/202612051500_trial_seat_holds.sql and 202612051540_trial_fixes.sql. The database is the authority.
import type { TrialRow } from './rules';
export const HOLD_HOURS = 48;
export const CLOSED_STATES: TrialRow['status'][] = ['declined', 'enrolled', 'expired', 'cancelled'];
export const isClosed = (r: Pick<TrialRow, 'status'>) => CLOSED_STATES.includes(r.status);
const ms = (iso: string | null | undefined) => (iso ? Date.parse(iso) : NaN);
/** A hold is live only before its expiry instant (exactly 48h is expired). */
export const holdLive = (r: Pick<TrialRow, 'status' | 'hold_expires_at'>, now: Date) => (r.status === 'accepted' || r.status === 'waitlisted') && ms(r.hold_expires_at) > now.getTime();
export const holdExpiresAt = (from: Date) => new Date(from.getTime() + HOLD_HOURS * 3_600_000).toISOString();
/** Whole hours and minutes left on a hold, for the label "Seat held for 47h 59m". Null when there is no live hold. */
export function holdLeft(r: Pick<TrialRow, 'status' | 'hold_expires_at'>, now: Date): { hours: number; minutes: number } | null {
  if (!holdLive(r, now)) return null; const m = Math.floor((ms(r.hold_expires_at) - now.getTime()) / 60_000); return { hours: Math.floor(m / 60), minutes: m % 60 };
}
export const holdLabel = (r: Pick<TrialRow, 'status' | 'hold_expires_at'>, now: Date) => { const h = holdLeft(r, now); return h ? `Seat held for ${h.hours}h ${h.minutes}m` : null; };
/** Seats free = capacity (null = no limit) minus enrolled minus live holds, never below zero. */
export function seatsFree(capacity: number | null, enrolled: number, rows: Pick<TrialRow, 'status' | 'hold_expires_at'>[], now: Date): number {
  if (capacity === null) return Number.MAX_SAFE_INTEGER; return Math.max(0, capacity - enrolled - rows.filter(r => holdLive(r, now)).length);
}
/** The one family who may be offered a freed seat: the oldest waiting family with no offer yet, and only when no offer is open. */
export function nextWaitlisted<T extends Pick<TrialRow, 'id' | 'status' | 'created_at' | 'seat_offered_at' | 'family_reply' | 'hold_expires_at'> & { waitlisted_at?: string | null }>(rows: T[], now: Date): T | null {
  if (rows.some(r => r.status === 'waitlisted' && r.seat_offered_at && !r.family_reply && holdLive(r, now))) return null;
  const wait = rows.filter(r => r.status === 'waitlisted' && !r.seat_offered_at).sort((a, b) => ms(a.waitlisted_at ?? a.created_at) - ms(b.waitlisted_at ?? b.created_at) || ms(a.created_at) - ms(b.created_at) || a.id.localeCompare(b.id));
  return wait[0] ?? null;
}
export const SEAT_REFUSED_HINT = 'The last place is taken. Propose another time.';
type Rpc = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
/** Makes Expired stick in the database (a refused action rolls back its own lazy expiry). Failure is silent: the screen still treats time-expired rows as closed. */
export async function sweepTrials(c: Rpc | null | undefined, academy: string): Promise<boolean> { if (!c) return false; try { return !(await c.rpc('sweep_trial_requests', { target_academy: academy })).error; } catch { return false; } }
