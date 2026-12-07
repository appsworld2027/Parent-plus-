// P120 item 2 (C9): once candidate 202612070320 is applied, a Coach cannot read public.batches (no row policy: the fee column
// must never reach a Coach). Classes must then read batch names through public.staff_batch_list (no fee column).
// Owner and Admin keep the table read (Admin has fees_view). The role check fails open to the table read only, which the
// database still guards; it never invents a fee for a Coach.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeSupabase, type Call } from './support/fakeSupabase';

const holder = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('../src/auth/client', () => ({ get supabase() { return holder.client; } }));
vi.mock('../src/diagnostics', () => ({ diagnostics: { record: () => ({ reference: 'ref-1' }) } }));
import { loadClasses } from '../src/classes/service';
import { loadStaffBatches, resetStaffRoleCache } from '../src/staff/staffBatches';

type Rpc = { name: string; args?: Record<string, unknown> };
function use(role: unknown, opts: { roleError?: boolean; listError?: boolean } = {}) {
  const rpcs: Rpc[] = [];
  const f = fakeSupabase((call: Call) => call.table === 'batches' ? { data: [{ id: 'b1', name: 'Clay', room: 'R1', monthly_fee_paise: 150000, archived_at: null, instructor: 'Owner' }] } : { data: [] });
  const rpc = async (name: string, args?: Record<string, unknown>) => {
    rpcs.push({ name, args });
    if (name === 'staff_role') return opts.roleError ? { data: null, error: { message: 'boom' } } : { data: role, error: null };
    if (name === 'staff_batch_list') return opts.listError ? { data: null, error: { code: '42501', message: 'Academy unavailable' } } : { data: [{ id: 'b1', name: 'Clay', room: 'R1', instructor: 'Owner' }], error: null };
    return { data: null, error: null };
  };
  holder.client = { ...f.client, rpc };
  return { f, rpcs };
}

describe('Classes batch read follows the staff role', () => {
  beforeEach(() => { holder.client = null; resetStaffRoleCache(); });
  it('a Coach reads batches through staff_batch_list, never the batches table, and gets no fee', async () => {
    const { f, rpcs } = use('coach');
    const ctx = await loadClasses('acad', '2026-12-07', 'Asia/Kolkata');
    expect(f.calls.map(c => c.table)).not.toContain('batches');
    expect(rpcs).toContainEqual({ name: 'staff_batch_list', args: { target_academy: 'acad' } });
    expect(ctx.batches).toEqual([{ id: 'b1', name: 'Clay', room: 'R1', instructor: 'Owner', monthly_fee_paise: 0, archived_at: null }]);
  });
  it.each(['owner', 'admin'])('the %s keeps the batches table read (fee included)', async role => {
    const { f, rpcs } = use(role);
    const ctx = await loadClasses('acad', '2026-12-07', 'Asia/Kolkata');
    expect(f.calls.map(c => c.table)).toContain('batches');
    expect(rpcs.map(r => r.name)).not.toContain('staff_batch_list');
    expect(ctx.batches[0].monthly_fee_paise).toBe(150000);
  });
  it('a Coach whose list is refused gets an error, never an empty or invented list', async () => {
    use('coach', { listError: true });
    await expect(loadClasses('acad', '2026-12-07', 'Asia/Kolkata')).rejects.toMatchObject({ code: '42501' });
  });
  it('an unknown role (old database without staff_role) keeps the table read, which the database still guards', async () => {
    const { f } = use(null, { roleError: true });
    await loadClasses('acad', '2026-12-07', 'Asia/Kolkata');
    expect(f.calls.map(c => c.table)).toContain('batches');
  });
  it('the role is asked once per academy, not on every reload', async () => {
    const { rpcs } = use('coach');
    await loadClasses('acad', '2026-12-07', 'Asia/Kolkata'); await loadClasses('acad', '2026-12-08', 'Asia/Kolkata');
    expect(rpcs.filter(r => r.name === 'staff_role')).toHaveLength(1);
  });
  it('loadStaffBatches returns null for owner and admin (caller keeps its own read) and rows for a coach', async () => {
    use('owner'); expect(await loadStaffBatches('acad')).toBeNull();
    resetStaffRoleCache(); use('coach'); expect(await loadStaffBatches('acad')).toHaveLength(1);
  });
});
