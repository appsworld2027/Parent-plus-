// V6 staff roles service (lane L6): thin, fail-closed wrappers over staff_role / grant_staff_role / revoke_staff_role (candidate 202612051510).
import type { Role } from './roles';
type Rpc = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
type Fail = { ok: false; reason: string };
const SAFE = ['That person cannot be added', 'Choose 1 to 50 batches of this academy', 'Choose admin or coach', 'Too many staff']; // our own plain-English refusals only
export async function myRole(c: Rpc | null | undefined, academy: string): Promise<{ ok: true; role: Role | null } | Fail> {
  if (!c) return { ok: false, reason: 'Not available right now.' };
  try { const r = await c.rpc('staff_role', { target_academy: academy }); if (r.error) return { ok: false, reason: 'Could not check your role. Try again.' };
    return { ok: true, role: r.data === 'owner' || r.data === 'admin' || r.data === 'coach' || r.data === 'assistant' ? r.data : null }; }
  catch { return { ok: false, reason: 'Could not check your role. Check the connection.' }; }
}
export async function grantStaff(c: Rpc | null | undefined, academy: string, i: { email: string; role: 'admin' | 'coach'; batches: string[] }): Promise<{ ok: true; id: string | null } | Fail> {
  const email = i.email.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { ok: false, reason: 'Enter a valid email address.' };
  if (i.role === 'coach' && (i.batches.length < 1 || i.batches.length > 50)) return { ok: false, reason: 'Choose 1 to 50 batches for a coach.' };
  if (!c) return { ok: false, reason: 'Not available right now.' };
  try { const r = await c.rpc('grant_staff_role', { target_academy: academy, email_in: email, role_in: i.role, batches_in: i.role === 'coach' ? i.batches : [] });
    if (r.error) { const m = r.error.message ?? ''; return { ok: false, reason: SAFE.find(x => m.includes(x)) ?? 'Could not add this person. You may not have permission.' }; }
    return { ok: true, id: typeof r.data === 'string' ? r.data : null }; }
  catch { return { ok: false, reason: 'Could not add this person. Check the connection.' }; }
}
export async function revokeStaff(c: Rpc | null | undefined, id: string): Promise<{ ok: true } | Fail> {
  if (!c) return { ok: false, reason: 'Not available right now.' };
  try { const r = await c.rpc('revoke_staff_role', { target_id: id }); return r.error ? { ok: false, reason: 'Could not remove this person. You may not have permission.' } : { ok: true }; }
  catch { return { ok: false, reason: 'Could not remove this person. Check the connection.' }; }
}
