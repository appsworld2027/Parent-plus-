// V6 (S-36, BR-06): the rental end date on the coach-private venue note. Fail-closed; plain-English refusals only.
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
/** Blank clears the date. Otherwise a real calendar date YYYY-MM-DD from 2020-01-01 to 2100-01-01 (the database enforces the same range). */
export function checkRentalEnd(input: string): { ok: true; value: string | null } | { ok: false; reason: string } {
  const v = input.trim(); if (!v) return { ok: true, value: null };
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v), bad = { ok: false as const, reason: 'Enter the date as YYYY-MM-DD, for example 2027-01-19.' };
  if (!m) return bad; const t = Date.parse(`${v}T00:00:00Z`);
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== v) return bad;
  if (v < '2020-01-01' || v > '2100-01-01') return { ok: false, reason: 'Choose a date between 2020 and 2100.' };
  return { ok: true, value: v };
}
export async function saveRentalEnd(c: RpcLike | null | undefined, batch: string, date: string | null): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (date !== null) { const k = checkRentalEnd(date); if (!k.ok) return k; }
  if (!c) return { ok: false, reason: 'Not available right now.' };
  try { const r = await c.rpc('save_venue_rental_end', { target_batch: batch, ends_on_in: date }); return r.error ? { ok: false, reason: 'Could not save the rental end. Only the owner can change it. Try again.' } : { ok: true }; }
  catch { return { ok: false, reason: 'Could not save the rental end. Check the connection and try again.' }; }
}
