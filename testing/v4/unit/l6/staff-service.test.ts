// V6 lane L6: S-40 app-side wrappers. Fictional data only.
import { describe, expect, it } from 'vitest';
import { myRole, grantStaff, revokeStaff } from '../../../../src/staff/roleService';
const rpc = (r: { data?: unknown; error?: { message: string } | null } | 'throw') => { const calls: [string, unknown][] = []; return { calls, rpc: async (n: string, a?: Record<string, unknown>) => { calls.push([n, a]); if (r === 'throw') throw new Error('x'); return { data: r.data ?? null, error: r.error ?? null }; } }; };
describe('S-40 staff role service', () => {
  it('S-40 myRole returns only the four known roles; anything else is null; failures are plain', async () => {
    for (const r of ['owner', 'admin', 'coach', 'assistant']) expect(await myRole(rpc({ data: r }), 'a')).toEqual({ ok: true, role: r });
    expect(await myRole(rpc({ data: 'root' }), 'a')).toEqual({ ok: true, role: null }); expect(await myRole(rpc({ data: null }), 'a')).toEqual({ ok: true, role: null });
    expect((await myRole(rpc({ error: { message: 'x' } }), 'a')).ok).toBe(false); expect((await myRole(rpc('throw'), 'a')).ok).toBe(false); expect((await myRole(null, 'a')).ok).toBe(false);
  });
  it('S-40 grant validates before any call; coach needs batches; admin sends none', async () => {
    const c = rpc({ data: 'id1' });
    expect((await grantStaff(c, 'a', { email: 'nope', role: 'admin', batches: [] })).ok).toBe(false); expect((await grantStaff(c, 'a', { email: 'x@example.test', role: 'coach', batches: [] })).ok).toBe(false); expect(c.calls).toHaveLength(0);
    expect(await grantStaff(c, 'a', { email: ' X@Example.test ', role: 'admin', batches: ['b1'] })).toEqual({ ok: true, id: 'id1' });
    expect(c.calls[0]).toEqual(['grant_staff_role', { target_academy: 'a', email_in: 'X@Example.test', role_in: 'admin', batches_in: [] }]);
  });
  it('S-40 only our own refusals are shown; database internals never leak', async () => {
    expect(await grantStaff(rpc({ error: { message: 'That person cannot be added' } }), 'a', { email: 'x@example.test', role: 'admin', batches: [] })).toEqual({ ok: false, reason: 'That person cannot be added' });
    const leak = await grantStaff(rpc({ error: { message: 'relation public.academy_staff violates constraint' } }), 'a', { email: 'x@example.test', role: 'admin', batches: [] }); expect(leak.ok === false && leak.reason).not.toMatch(/relation|constraint/);
  });
  it('S-40 revoke calls once and fails plainly', async () => {
    const c = rpc({ data: true }); expect(await revokeStaff(c, 's1')).toEqual({ ok: true }); expect(c.calls).toEqual([['revoke_staff_role', { target_id: 's1' }]]);
    expect((await revokeStaff(rpc({ error: { message: 'Not available' } }), 's1')).ok).toBe(false); expect((await revokeStaff(rpc('throw'), 's1')).ok).toBe(false);
  });
});
