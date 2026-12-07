// P120 item 2 (C9): a Coach-role staff member cannot read public.batches once candidate 202612070320 is applied (no row policy,
// because the fee column must never reach a Coach). Coach screens read batch names through public.staff_batch_list instead
// (id, name, room, instructor; no fee). Owner and Admin keep their own table read (Admin has fees_view).
import { supabase } from '../auth/client';
import type { Batch } from '../roster/model';
import { myRole } from './roleService';
import type { Role } from './roles';

const roles = new Map<string, Promise<Role | null>>();
/** Tests and sign-out: forget the cached roles. */
export function resetStaffRoleCache() { roles.clear(); }
/** The caller's role in this academy, asked once per academy. Unknown (old database, offline) is null; the database still guards. */
export function staffRole(academy: string): Promise<Role | null> {
  let r = roles.get(academy);
  if (!r) {
    r = myRole(supabase as never, academy).then(x => { if (!x.ok) roles.delete(academy); return x.ok ? x.role : null; });
    roles.set(academy, r);
  }
  return r;
}
/** Live batches for a Coach through staff_batch_list (fee is never read: monthly_fee_paise is a 0 placeholder, not a price).
 * Returns null for every other role, so the caller keeps its current read. A refusal is thrown, never turned into an empty list. */
export async function loadStaffBatches(academy: string): Promise<Batch[] | null> {
  if (!supabase || (await staffRole(academy)) !== 'coach') return null;
  const r = await supabase.rpc('staff_batch_list', { target_academy: academy });
  if (r.error) throw r.error;
  return ((r.data ?? []) as { id: string; name: string; room: string | null; instructor: string | null }[])
    .map(b => ({ id: b.id, name: b.name, room: b.room ?? '', instructor: b.instructor ?? undefined, monthly_fee_paise: 0, archived_at: null }));
}
