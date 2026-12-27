// V6 lane L6: S-40 app-side wrappers. Fictional data only.
import { describe, expect, it } from 'vitest';
import { myRole, revokeStaff, setStaffRole } from '../../../../src/staff/roleService';
const rpc = (r: { data?: unknown; error?: { message: string } | null } | 'throw') => { const calls: [string, unknown][] = []; return { calls, rpc: async (n: string, a?: Record<string, unknown>) => { calls.push([n, a]); if (r === 'throw') throw new Error('x'); return { data: r.data ?? null, error: r.error ?? null }; } }; };
describe('S-40 staff role service', () => {
  it('S-40 myRole returns only the four known roles; anything else is null; failures are plain', async () => {
    for (const r of ['owner', 'admin', 'coach', 'assistant']) expect(await myRole(rpc({ data: r }), 'a')).toEqual({ ok: true, role: r });
    expect(await myRole(rpc({ data: 'root' }), 'a')).toEqual({ ok: true, role: null }); expect(await myRole(rpc({ data: null }), 'a')).toEqual({ ok: true, role: null });
    expect((await myRole(rpc({ error: { message: 'x' } }), 'a')).ok).toBe(false); expect((await myRole(rpc('throw'), 'a')).ok).toBe(false); expect((await myRole(null, 'a')).ok).toBe(false);
  });
  it('S-40 a role change validates before any call; a coach may have none, as when joining (QA-DEF-13547), and 50 at most; admin sends none; OD-8: no e-mail address is ever sent', async () => {
    const c = rpc({ data: 'id1' });
    expect((await setStaffRole(c, 's1', { role: 'coach', batches: Array.from({ length: 51 }, (_, i) => `b${i}`) })).ok).toBe(false); expect(c.calls).toHaveLength(0);
    expect(await setStaffRole(rpc({ data: 'id1' }), 's1', { role: 'coach', batches: [] })).toEqual({ ok: true });
    expect(await setStaffRole(c, 's1', { role: 'admin', batches: ['b1'] })).toEqual({ ok: true });
    expect(c.calls).toEqual([['set_staff_role', { target_id: 's1', role_in: 'admin', batches_in: [] }]]);
  });
  it('S-40 only our own refusals are shown; database internals never leak', async () => {
    expect(await setStaffRole(rpc({ error: { message: 'Choose 1 to 50 batches of this academy' } }), 's1', { role: 'coach', batches: ['b1'] })).toEqual({ ok: false, reason: 'Choose 1 to 50 batches of this academy' });
    expect(await setStaffRole(rpc({ error: { message: 'Choose 0 to 50 batches of this academy' } }), 's1', { role: 'coach', batches: ['b1'] })).toEqual({ ok: false, reason: 'Choose 1 to 50 batches of this academy' }); // 202612254320
    const leak = await setStaffRole(rpc({ error: { message: 'relation public.academy_staff violates constraint' } }), 's1', { role: 'admin', batches: [] }); expect(leak.ok === false && leak.reason).not.toMatch(/relation|constraint/);
  });
  it('S-40 revoke calls once and fails plainly', async () => {
    const c = rpc({ data: true }); expect(await revokeStaff(c, 's1')).toEqual({ ok: true }); expect(c.calls).toEqual([['revoke_staff_role', { target_id: 's1' }]]);
    expect((await revokeStaff(rpc({ error: { message: 'Not available' } }), 's1')).ok).toBe(false); expect((await revokeStaff(rpc('throw'), 's1')).ok).toBe(false);
  });
});
