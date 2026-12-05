// @vitest-environment happy-dom
// Browserless interaction tests for the V6 Admin/Coach staff screen (S-40, BR-05). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { StaffRolesCard } from '../../src/staff/StaffRolesCard';
import { listStaff } from '../../src/staff/roleService';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { expect(el(l), l).toBeTruthy(); await act(async () => { el(l)!.click(); }); await tick(); };
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const A = 'a1', B1 = 'b1', B2 = 'b2';
const adminRow = { id: 's1', email: 'asha.admin@example.test', role: 'admin', granted_at: '2026-11-01T00:00:00Z', batches: [] };
const coachRow = { id: 's2', email: 'tara.coach@example.test', role: 'coach', granted_at: '2026-11-02T00:00:00Z', batches: [{ id: B1, name: 'Art Basics' }] };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mount = async (role: any, rpc: (n: string, a: any) => any) => {
  const calls: [string, any][] = []; const client = { rpc: async (n: string, a: any) => { calls.push([n, a]); return rpc(n, a); } } as any;
  await act(async () => { root.render(<StaffRolesCard role={role} academy={A} client={client} loadBatches={async () => [{ id: B1, name: 'Art Basics' }, { id: B2, name: 'Chess' }]} />); }); await tick(); return calls;
};

describe('who sees the staff screen (permission)', () => {
  for (const role of ['owner', 'admin']) it(`${role} sees it and the list loads`, async () => {
    await mount(role, (n) => (n === 'list_staff' ? { data: [adminRow, coachRow], error: null } : { data: null, error: null }));
    expect(text()).toContain('Admin and coaches'); expect(text()).toContain('tara.coach@example.test · Coach'); expect(text()).toContain('Art Basics');
  });
  for (const role of ['coach', 'assistant', null, undefined, 'root']) it(`${String(role)} sees nothing and no call is made`, async () => {
    const calls = await mount(role, () => ({ data: [adminRow], error: null }));
    expect(text()).toBe(''); expect(calls).toHaveLength(0);
  });
});
describe('roles offered', () => {
  it('owner can add an Admin or a Coach; D-04: an admin sees the list read-only with "Only the owner manages staff."', async () => {
    await mount('owner', () => ({ data: [], error: null })); expect(el('Role Admin')).toBeTruthy(); expect(el('Role Coach')).toBeTruthy();
    await act(async () => { root.unmount(); }); root = createRoot(host);
    const calls = await mount('admin', () => ({ data: [], error: null })); expect(el('Role Admin')).toBeNull(); expect(el('Role Coach')).toBeNull(); expect(el('Staff email')).toBeNull(); expect(el('Add person')).toBeNull();
    expect(text()).toContain('Only the owner manages staff.'); expect(calls.map(c => c[0])).toEqual(['list_staff']);
  });
});
describe('add and remove', () => {
  it('a coach needs a valid email and a batch; one call on a double tap; the list refreshes', async () => {
    let list: any[] = [];
    const calls = await mount('owner', (n) => { if (n === 'list_staff') return { data: list, error: null }; if (n === 'grant_staff_role') { list = [coachRow]; return { data: 's2', error: null }; } return { data: null, error: null }; });
    expect(text()).toContain('No admins or coaches yet.');
    await click('Add person'); expect(text()).toContain('Enter a valid email address.');
    await type('Staff email', 'tara.coach@example.test'); await click('Add person'); expect(text()).toContain('Choose 1 to 50 batches for a coach.');
    await click('Batch Art Basics'); await act(async () => { el('Add person')!.click(); el('Add person')!.click(); }); await tick();
    const g = calls.filter(c => c[0] === 'grant_staff_role'); expect(g).toHaveLength(1); expect(g[0][1]).toEqual({ target_academy: A, email_in: 'tara.coach@example.test', role_in: 'coach', batches_in: [B1] });
    expect(text()).toContain('Added.'); expect(text()).toContain('tara.coach@example.test · Coach');
  });
  it('an admin row needs no batches', async () => {
    const calls = await mount('owner', (n) => ({ data: n === 'list_staff' ? [] : 's1', error: null }));
    await click('Role Admin'); await type('Staff email', 'asha.admin@example.test'); await click('Add person');
    expect(calls.find(c => c[0] === 'grant_staff_role')![1]).toEqual({ target_academy: A, email_in: 'asha.admin@example.test', role_in: 'admin', batches_in: [] });
  });
  it('remove asks to confirm; Keep cancels; Yes removes once', async () => {
    let list = [coachRow];
    const calls = await mount('owner', (n) => { if (n === 'list_staff') return { data: list, error: null }; if (n === 'revoke_staff_role') { list = []; return { data: true, error: null }; } return { data: null, error: null }; });
    await click('Remove tara.coach@example.test'); await click('Keep'); expect(calls.some(c => c[0] === 'revoke_staff_role')).toBe(false);
    await click('Remove tara.coach@example.test'); await click('Yes, remove tara.coach@example.test');
    expect(calls.filter(c => c[0] === 'revoke_staff_role')).toEqual([['revoke_staff_role', { target_id: 's2' }]]); expect(text()).toContain('Removed.'); expect(text()).toContain('No admins or coaches yet.');
  });
  it('D-04 an admin cannot remove anyone (no Remove button on any row)', async () => {
    await mount('admin', (n) => ({ data: n === 'list_staff' ? [adminRow, coachRow] : null, error: null }));
    expect(el('Remove asha.admin@example.test')).toBeNull(); expect(el('Remove tara.coach@example.test')).toBeNull(); expect(text()).toContain('tara.coach@example.test · Coach');
  });
  it('a refusal from the database shows plain words, never the raw error', async () => {
    await mount('owner', (n) => (n === 'list_staff' ? { data: [], error: null } : { data: null, error: { message: 'duplicate key value violates unique constraint "x"' } }));
    await type('Staff email', 'x@example.test'); await click('Role Admin'); await click('Add person');
    expect(text()).toContain('Could not add this person.'); expect(text()).not.toContain('duplicate key');
  });
});
describe('failure and recovery', () => {
  it('a failed load says so, never "no staff", and Try again recovers', async () => {
    let fail = true;
    await mount('owner', (n) => (n === 'list_staff' ? (fail ? { data: null, error: { message: 'boom' } } : { data: [coachRow], error: null }) : { data: null, error: null }));
    expect(text()).toContain('Staff could not be loaded.'); expect(text()).not.toContain('No admins or coaches yet.');
    fail = false; await click('Try again'); expect(text()).toContain('tara.coach@example.test · Coach');
  });
  it('listStaff fails closed on a missing client, a thrown error and a malformed payload', async () => {
    expect((await listStaff(null, A)).ok).toBe(false);
    expect((await listStaff({ rpc: async () => { throw new Error('net'); } } as any, A)).ok).toBe(false);
    expect((await listStaff({ rpc: async () => ({ data: { not: 'a list' }, error: null }) } as any, A)).ok).toBe(false);
    const ok = await listStaff({ rpc: async () => ({ data: [adminRow, { id: 1 }, null], error: null }) } as any, A); expect(ok).toEqual({ ok: true, rows: [adminRow] }); // bad rows dropped
  });
});
