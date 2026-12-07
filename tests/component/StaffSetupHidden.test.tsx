// @vitest-environment happy-dom
// QA-PC-003 PROVISIONAL: a Coach-role staff member on Today does not see the owner setup actions
// ("Start with one class" / "Create my class", "Set up your first teaching batch"). Owner and Admin still do. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id', default: {} }));
const who = vi.hoisted(() => ({ role: 'owner' as string | null, provider: true }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => { if (!who.provider) throw new Error('Auth provider missing'); return { academy: { id: 'ac', role: who.role } }; } }));
vi.mock('../../src/roster/service', () => ({ loadRoster: async () => ({ students: [], batches: [] }), saveBatch: async () => {}, saveStudent: async () => {} }));
vi.mock('../../src/classes/service', () => ({ saveClass: async () => {} }));
import { QuickStartGate } from '../../src/quickstart/QuickStartGate';
import { CoachSetupCard } from '../../src/onboarding/CoachSetupCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const render = async (node: React.ReactNode) => { await act(async () => { root.render(<>{node}</>); }); for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); who.role = 'owner'; who.provider = true; });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const both = <><QuickStartGate academy="ac" timezone="Asia/Kolkata" onReady={() => {}} /><CoachSetupCard academy="ac" onStart={() => {}} /></>;

describe('QA-PC-003: owner setup actions on Today', () => {
  it('hides "Start with one class" and "Set up your first teaching batch" for a Coach-role staff member', async () => {
    who.role = 'coach'; await render(both);
    expect(host.textContent).not.toContain('Start with one class'); expect(host.textContent).not.toContain('Create my class');
    expect(host.textContent).not.toContain('Set up your first teaching batch'); expect(host.textContent).not.toContain('Create batch and scan students');
  });
  it('an unknown or missing role is treated as Coach (least privilege): hidden', async () => {
    who.role = null; await render(both);
    expect(host.textContent).not.toContain('Start with one class'); expect(host.textContent).not.toContain('Set up your first teaching batch');
  });
  it('the owner still sees both', async () => {
    await render(both);
    expect(host.textContent).toContain('Start with one class'); expect(host.textContent).toContain('Set up your first teaching batch');
  });
  it('an Admin still sees both (Admin may manage batches, as in the menu)', async () => {
    who.role = 'admin'; await render(both);
    expect(host.textContent).toContain('Start with one class'); expect(host.textContent).toContain('Set up your first teaching batch');
  });
});
