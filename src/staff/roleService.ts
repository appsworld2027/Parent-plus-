// V6 staff roles service (lane L6): thin, fail-closed wrappers over staff_role / set_staff_role / revoke_staff_role (candidates 202612051510, 202612232100).
// OD-8: a person joins only with the private invite link (src/spaces/links.ts); a role is set on somebody who has joined, never by e-mail address.
import { shipped, type AppTextKey, type Words } from '../library';
import type { Role } from './roles';
type Rpc = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
type Fail = { ok: false; reason: string };
/** The database's own refusals (left) that are safe to repeat, as a line of the library. */
const SAFE: [RegExp, AppTextKey][] = [[/Choose 1 to 50 batches of this academy/, 'staff.choose-batches-of-this-academy'], [/Choose admin or coach/, 'staff.choose-admin-or-coach']];
export async function myRole(c: Rpc | null | undefined, academy: string): Promise<{ ok: true; role: Role | null } | Fail> {
  if (!c) return { ok: false, reason: shipped('shell.not-available') };
  try { const r = await c.rpc('staff_role', { target_academy: academy }); if (r.error) return { ok: false, reason: 'Could not check your role. Try again.' };
    return { ok: true, role: r.data === 'owner' || r.data === 'admin' || r.data === 'coach' || r.data === 'assistant' ? r.data : null }; }
  catch { return { ok: false, reason: 'Could not check your role. Check the connection.' }; }
}
export async function setStaffRole(c: Rpc | null | undefined, id: string, i: { role: 'admin' | 'coach'; batches: string[] }, t: Words = shipped): Promise<{ ok: true } | Fail> {
  if (i.role === 'coach' && (i.batches.length < 1 || i.batches.length > 50)) return { ok: false, reason: t('staff.choose-batches-for-a-coach') };
  if (!c) return { ok: false, reason: t('shell.not-available') };
  try { const r = await c.rpc('set_staff_role', { target_id: id, role_in: i.role, batches_in: i.role === 'coach' ? i.batches : [] });
    if (r.error) { const m = r.error.message ?? ''; return { ok: false, reason: t(SAFE.find(([said]) => said.test(m))?.[1] ?? 'staff.role-not-changed') }; }
    return { ok: true }; }
  catch { return { ok: false, reason: t('staff.role-not-changed-offline') }; }
}
export async function revokeStaff(c: Rpc | null | undefined, id: string, t: Words = shipped): Promise<{ ok: true } | Fail> {
  if (!c) return { ok: false, reason: t('shell.not-available') };
  try { const r = await c.rpc('revoke_staff_role', { target_id: id }); return r.error ? { ok: false, reason: t('staff.person-not-removed') } : { ok: true }; }
  catch { return { ok: false, reason: t('staff.person-not-removed-offline') }; }
}
export type StaffRow = { id: string; email: string; role: 'admin' | 'coach'; granted_at: string; batches: { id: string; name: string }[] };
const isRow = (r: any): r is StaffRow => !!r && typeof r.id === 'string' && typeof r.email === 'string' && (r.role === 'admin' || r.role === 'coach') && typeof r.granted_at === 'string' && Array.isArray(r.batches);
/** Active admins and coaches (owner and admin only; the database refuses everyone else). Malformed rows are dropped, never shown. */
export async function listStaff(c: Rpc | null | undefined, academy: string): Promise<{ ok: true; rows: StaffRow[] } | Fail> {
  if (!c) return { ok: false, reason: shipped('shell.not-available') };
  try { const r = await c.rpc('list_staff', { target_academy: academy }); if (r.error || !Array.isArray(r.data)) return { ok: false, reason: 'Staff could not be loaded.' };
    return { ok: true, rows: (r.data as unknown[]).filter(isRow).map(x => ({ ...x, batches: x.batches.filter(b => b && typeof b.id === 'string' && typeof b.name === 'string') })) }; }
  catch { return { ok: false, reason: 'Staff could not be loaded.' }; }
}
