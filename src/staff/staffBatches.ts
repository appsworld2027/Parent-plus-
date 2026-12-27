// P120 item 2 (C9): a Coach-role staff member cannot read public.batches once candidate 202612070320 is applied (no row policy,
// because the fee column must never reach a Coach). Coach screens read batch names through public.staff_batch_list instead
// (id, name, room, instructor; no fee). Owner and Admin keep their own table read (Admin has fees_view).
import { supabase } from '../auth/client';
import type { Batch } from '../roster/model';
import { myRole } from './roleService';
import type { Role } from './roles';

// P121 (review LOW): keyed by signed-in user AND academy, so a second user on the same device never inherits the first user's role.
const roles = new Map<string, Promise<Role | null>>();
/** Tests: forget the cached roles. (Sign-out needs no call: the next user has another key.) */
export function resetStaffRoleCache() { roles.clear(); }
async function signedInUser(): Promise<string> {
  try { const r = await (supabase as unknown as { auth?: { getSession?: () => Promise<{ data?: { session?: { user?: { id?: string } } | null } }> } } | null)?.auth?.getSession?.(); return r?.data?.session?.user?.id ?? ''; }
  catch { return ''; }
}
/** The caller's role in this academy, asked once per user and academy. Unknown (old database, offline) is null; the database still guards. */
export async function staffRole(academy: string): Promise<Role | null> {
  const key = `${await signedInUser()}|${academy}`;
  let r = roles.get(key);
  if (!r) {
    r = myRole(supabase as never, academy).then(x => { if (!x.ok) roles.delete(key); return x.ok ? x.role : null; });
    roles.set(key, r);
  }
  return r;
}
/** The list is also refused to a coach who has no class yet (QA-DEF-13486). Their own live grant says which it is; no grant, or
 * no answer, leaves it a refusal. */
async function noClassYet(academy: string, refusal: { code?: string }): Promise<boolean> {
  if (refusal.code !== '42501' || !supabase) return false;
  try {
    const mine = await supabase.from('academy_staff').select('id').eq('academy_id', academy).eq('user_id', await signedInUser()).eq('role', 'coach').is('revoked_at', null).maybeSingle();
    return !mine.error && !!mine.data;
  } catch { return false; }
}
/** Live batches for a Coach through staff_batch_list (fee is never read: monthly_fee_paise is a 0 placeholder, not a price).
 * Returns null for every other role, so the caller keeps its current read. A refusal is thrown, never turned into an empty list; a coach with no class yet gets one. */
export async function loadStaffBatches(academy: string): Promise<Batch[] | null> {
  if (!supabase || (await staffRole(academy)) !== 'coach') return null;
  const r = await supabase.rpc('staff_batch_list', { target_academy: academy });
  if (r.error) { if (await noClassYet(academy, r.error)) return []; throw r.error; }
  return ((r.data ?? []) as { id: string; name: string; room: string | null; instructor: string | null }[])
    .map(b => ({ id: b.id, name: b.name, room: b.room ?? '', instructor: b.instructor ?? undefined, monthly_fee_paise: 0, archived_at: null }));
}
export type BatchNamesRead = { data: { id: string; name: string }[] | null; error: unknown };
/** P121: id and name of the batches a screen may show. A Coach reads staff_batch_list (a refusal throws); every other role runs the
 * screen's own table read unchanged. */
export async function batchNames(academy: string, ownRead: () => PromiseLike<BatchNamesRead>): Promise<BatchNamesRead> {
  const coach = await loadStaffBatches(academy);
  return coach ? { data: coach.map(b => ({ id: b.id, name: b.name })), error: null } : await ownRead();
}
