// Membership source for the shell role (lane L1): an Admin or Coach has no academy of their own, so the app asks the database
// for the academy they were granted (candidate 202612051700 my_staff_academy). Fails closed: only 'admin' or 'coach' ever come back.
type Rpc = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export type StaffAcademy = { id: string; name: string; timezone: string; currency: string; role: 'admin' | 'coach' };
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
export async function loadStaffAcademy(c: Rpc): Promise<StaffAcademy | null> {
  const r = await c.rpc('my_staff_academy');
  if (r.error) throw new Error('Staff academy lookup failed');
  const row = Array.isArray(r.data) ? r.data[0] : null;
  if (!row || typeof row !== 'object') return null;
  const { id, name, timezone, currency, role } = row as Record<string, unknown>;
  if (!text(id) || !text(name) || !text(timezone) || !text(currency) || (role !== 'admin' && role !== 'coach')) return null;
  return { id, name, timezone, currency, role };
}
