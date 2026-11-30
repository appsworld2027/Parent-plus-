// G9 own holidays (coach-private dates the repeat planner skips). Nothing is cancelled automatically.
import { pagedRows, type ReadClient } from '../reports/data';
export type Holiday = { id: string; on_date: string; name: string };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
const realDate = (d: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const t = Date.parse(`${d}T12:00:00Z`); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d && Number(d.slice(0, 4)) >= 2000 && Number(d.slice(0, 4)) <= 2100; };
export function checkHoliday(date: string, name: string): string | null {
  if (!realDate(date.trim())) return 'Enter the date as YYYY-MM-DD, for example 2026-12-24.';
  const n = name.trim(); if (!n) return 'Enter a name for the holiday.'; if ([...n].length > 60) return 'Keep the name to 60 characters or fewer.'; return null;
}
export const sortHolidays = (rows: Holiday[]) => [...rows].sort((a, b) => a.on_date.localeCompare(b.on_date) || a.id.localeCompare(b.id));
const fail = (reason: string) => ({ ok: false as const, reason });
export async function addHoliday(c: RpcLike | null | undefined, academy: string, i: { date: string; name: string }): Promise<{ ok: true; id: string | null } | { ok: false; reason: string }> {
  const bad = checkHoliday(i.date, i.name); if (bad) return fail(bad); if (!c) return fail('Not available right now. Nothing was saved.');
  try { const r = await c.rpc('add_academy_holiday', { target_academy: academy, on_in: i.date.trim(), name_in: i.name.trim() }); return r.error ? fail('Could not save. That date may already be a holiday, or you have 100 saved.') : { ok: true, id: typeof r.data === 'string' ? r.data : null }; }
  catch { return fail('Could not save. Check the connection and try again.'); }
}
export async function removeHoliday(c: RpcLike | null | undefined, id: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('remove_academy_holiday', { target_holiday: id }); return r.error ? fail('Could not remove it. It may already be gone.') : { ok: true }; }
  catch { return fail('Could not remove it. Check the connection and try again.'); }
}
export const loadHolidays = (c: ReadClient, academy: string) => pagedRows<Holiday>(c, 'academy_holidays', 'id,on_date,name', academy);
export async function loadHolidayDates(c: ReadClient, academy: string): Promise<string[]> { return sortHolidays(await loadHolidays(c, academy)).map(h => h.on_date); }
