// @vitest-environment happy-dom
// P70: the Staff and roles page mounts the Admin/Coach card (S-40, BR-05; PROVISIONAL D-04) above the assistants card. Fictional data only.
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
  it('an Admin sees the Admin and coaches card, told that only the owner adds Admins, and the assistants card', async () => {
    const t = await mount({ id: 'a1', role: 'admin' });
    expect(t).toContain('Staff and roles'); expect(t).toContain('Admin and coaches'); expect(t).toContain('Only the owner can add Admins.'); expect(t).toContain('Assistants for a1');
  });
  it('the owner sees the full card (can add Admins)', async () => {
    const t = await mount({ id: 'a1', role: 'owner' });
    expect(t).toContain('Admin and coaches'); expect(t).not.toContain('Only the owner can add Admins.');
  });
  it('fails closed: a Coach or a missing role never sees the Admin and coaches card', async () => {
    expect(await mount({ id: 'a1', role: 'coach' })).not.toContain('Admin and coaches');
    expect(await mount({ id: 'a1' })).not.toContain('Admin and coaches');
  });
  it('without a workspace it asks to sign in and loads nothing', async () => {
    const t = await mount(null); expect(t).toContain('Sign in to manage staff.'); expect(t).not.toContain('Assistants for');
  });
});
