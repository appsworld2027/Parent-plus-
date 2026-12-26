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
describe('OD-8: access never comes from an e-mail address', () => {
  it('the owner has no e-mail field and is sent to the invite link; D-04: an admin sees the list read-only', async () => {
    await mount('owner', () => ({ data: [coachRow], error: null })); expect(el('Staff email')).toBeNull(); expect(el('Add person')).toBeNull(); expect(text()).toContain('create an invite link below');
    await act(async () => { root.unmount(); }); root = createRoot(host);
    const calls = await mount('admin', () => ({ data: [coachRow], error: null })); expect(el('Change tara.coach@example.test')).toBeNull();
    expect(text()).toContain('Only the owner manages staff.'); expect(text()).not.toContain('create an invite link below'); expect(calls.map(c => c[0])).toEqual(['list_staff']);
  });
});
describe('change and remove', () => {
  it('a member who joined can be made an admin: by their staff id, once on a double tap, and the list refreshes', async () => {
    let list: any[] = [coachRow];
    const calls = await mount('owner', (n) => { if (n === 'list_staff') return { data: list, error: null }; if (n === 'set_staff_role') { list = [{ ...coachRow, id: 's3', role: 'admin', batches: [] }]; return { data: 's3', error: null }; } return { data: null, error: null }; });
    await click('Change tara.coach@example.test'); await click('Role Admin'); await act(async () => { el('Save role')!.click(); el('Save role')!.click(); }); await tick();
    expect(calls.filter(c => c[0] === 'set_staff_role')).toEqual([['set_staff_role', { target_id: 's2', role_in: 'admin', batches_in: [] }]]);
    expect(text()).toContain('Role changed.'); expect(text()).toContain('tara.coach@example.test · Admin'); expect(calls.some(c => c[0] === 'grant_staff_role')).toBe(false);
  });
  it('an archived batch the coach still has is not sent back: the owner can save', async () => {
    const calls = await mount('owner', (n) => ({ data: n === 'list_staff' ? [{ ...coachRow, batches: [...coachRow.batches, { id: 'old', name: 'Archived' }] }] : 's2', error: null }));
    await click('Change tara.coach@example.test'); await click('Save role'); expect(calls.find(c => c[0] === 'set_staff_role')![1]).toEqual({ target_id: 's2', role_in: 'coach', batches_in: [B1] });
  });
  it('a coach may be left without a class, as when joining (QA-DEF-13547); the current ones start chosen; Keep as it is changes nothing', async () => {
    const calls = await mount('owner', (n) => ({ data: n === 'list_staff' ? [coachRow] : 's2', error: null }));
    await click('Change tara.coach@example.test'); expect(el('Batch Art Basics')!.getAttribute('aria-checked')).toBe('true');
    await click('Batch Art Basics'); await click('Keep as it is'); expect(calls.some(c => c[0] === 'set_staff_role')).toBe(false);
    expect(el('Save role')).toBeNull(); await click('Change tara.coach@example.test'); await click('Batch Art Basics'); await click('Save role'); expect(calls.find(c => c[0] === 'set_staff_role')![1]).toEqual({ target_id: 's2', role_in: 'coach', batches_in: [] }); calls.length = 0;
    await click('Change tara.coach@example.test'); await click('Batch Chess'); await click('Save role');
    expect(calls.find(c => c[0] === 'set_staff_role')![1]).toEqual({ target_id: 's2', role_in: 'coach', batches_in: [B1, B2] });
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
    await mount('owner', (n) => (n === 'list_staff' ? { data: [coachRow], error: null } : { data: null, error: { message: 'duplicate key value violates unique constraint "x"' } }));
    await click('Change tara.coach@example.test'); await click('Role Admin'); await click('Save role');
    expect(text()).toContain('Could not change this role.'); expect(text()).not.toContain('duplicate key');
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
