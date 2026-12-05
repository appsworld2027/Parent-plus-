// @vitest-environment happy-dom
// P70: the Staff and roles page. Founder decision D-04 (P69 #253): only the owner manages staff; an Admin may open the page but it is read-only. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/staff/AssistantsCard', () => ({ AssistantsCard: ({ academy }: { academy: string }) => <div>Assistants for {academy}</div> }));
import { StaffView } from '../../src/ui/StaffView';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const client = { rpc: async () => ({ data: [], error: null }) } as any;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mount = async (academy: any) => { await act(async () => { root.render(<StaffView academy={academy} client={client} loadBatches={async () => []} />); }); await tick(); return host.textContent ?? ''; };

describe('Staff and roles page', () => {
  it('an Admin may open the page but it is read-only: it says only the owner manages staff and offers no add or remove', async () => {
    const t = await mount({ id: 'a1', role: 'admin' });
    expect(t).toContain('Staff and roles'); expect(t).toContain('Only the owner manages staff.');
    expect(t).not.toContain('Admin and coaches'); expect(t).not.toContain('Add person'); expect(t).not.toContain('Assistants for a1');
    expect(host.querySelector('input')).toBeNull();
  });
  it('the owner sees the full card (can add Admins and Coaches) and the assistants card', async () => {
    const t = await mount({ id: 'a1', role: 'owner' });
    expect(t).toContain('Admin and coaches'); expect(t).toContain('Assistants for a1'); expect(t).not.toContain('Only the owner manages staff.');
  });
  it('fails closed: a Coach or a missing role never sees the Admin and coaches card or the assistants card', async () => {
    for (const a of [{ id: 'a1', role: 'coach' }, { id: 'a1' }]) { const t = await mount(a); expect(t).not.toContain('Admin and coaches'); expect(t).not.toContain('Assistants for'); }
  });
  it('without a workspace it asks to sign in and loads nothing', async () => {
    const t = await mount(null); expect(t).toContain('Sign in to manage staff.'); expect(t).not.toContain('Assistants for');
  });
});
