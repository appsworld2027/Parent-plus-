// G4 venue notes (coach-only) and reschedule history wording.
import { localParts } from './model';
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export type Move = { id: string; old_starts_at: string; new_starts_at: string; created_at: string };
export function checkVenue(venue: string, rent: string): string | null {
  if (venue.trim().length > 200) return 'Keep the venue to 200 characters or fewer.';
  if (rent.trim().length > 300) return 'Keep the rent or booking note to 300 characters or fewer.';
  return null;
}
export async function saveVenueNote(c: RpcLike | null | undefined, batch: string, venue: string, rent: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const bad = checkVenue(venue, rent); if (bad) return { ok: false, reason: bad }; if (!c) return { ok: false, reason: 'Not available right now.' };
  try { const r = await c.rpc('save_venue_note', { target_batch: batch, venue_in: venue.trim(), rent_in: rent.trim() }); return r.error ? { ok: false, reason: 'Could not save the venue note. Try again.' } : { ok: true }; }
  catch { return { ok: false, reason: 'Could not save the venue note. Check the connection and try again.' }; }
}
const at = (iso: string, tz: string) => { const p = localParts(iso, tz); return `${p.date} ${p.time}`; };
export const moveText = (m: Move, tz: string) => `${at(m.old_starts_at, tz)} → ${at(m.new_starts_at, tz)}`;

// S-36: a hall rental that ends within 45 days (or already ended) shows a pill; no end date shows none.
export function venueEndWarning(endsOn: string | null | undefined, today: string): string | null {
  if (!endsOn || !/^\d{4}-\d{2}-\d{2}$/.test(endsOn)) return null;
  const days = Math.round((Date.parse(`${endsOn}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);
  return days <= 45 ? 'Ends within 45 days' : null;
}
