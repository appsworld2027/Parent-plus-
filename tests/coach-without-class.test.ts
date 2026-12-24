// QA-DEF-13486: a coach who joined by "Invite a coach" has no class yet. That is normal, not a fault. The database refuses the
// class list for them (42501), so their own live grant is the word that says which it is. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('../src/auth/client', () => ({ get supabase() { return holder.client; } }));
import { loadStaffBatches, resetStaffRoleCache } from '../src/staff/staffBatches';

type Db = { grant: boolean; code: string; grantError?: boolean; asked: [string, unknown][] };
const use = (o: Partial<Db> = {}) => {
  const db: Db = { grant: true, code: '42501', asked: [], ...o };
  holder.client = {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
    rpc: async (n: string) => n === 'staff_role' ? { data: 'coach', error: null } : { data: null, error: { code: db.code, message: 'Academy unavailable' } },
    from: (table: string) => { const q: any = {};
      q.select = () => q; q.eq = (k: string, v: unknown) => { db.asked.push([`${table}.${k}`, v]); return q; }; q.is = q.eq;
      q.maybeSingle = async () => db.grantError ? { data: null, error: { message: 'offline' } } : { data: db.grant ? { id: 'g1' } : null, error: null };
      return q; },
  };
  return db;
};
beforeEach(() => resetStaffRoleCache());

describe('a refused class list', () => {
  it('with the coach\'s own live grant there is no class yet: an empty list', async () => {
    const db = use(); expect(await loadStaffBatches('ac')).toEqual([]);
    expect(db.asked).toEqual([['academy_staff.academy_id', 'ac'], ['academy_staff.user_id', 'u1'], ['academy_staff.role', 'coach'], ['academy_staff.revoked_at', null]]);
  });
  it.each([['no live grant (removed)', { grant: false }], ['the grant cannot be read', { grantError: true }], ['another fault', { code: '57014' }]])('NEGATIVE: %s stays an error', async (_, o) => {
    use(o); await expect(loadStaffBatches('ac')).rejects.toMatchObject({ message: 'Academy unavailable' });
  });
});
