// @vitest-environment happy-dom
// FB16-S5 A4 (S5-A4-03): a simple "Sign out" on the Settings and account screen (this device only), next to "Sign out of all devices".
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const logout = vi.hoisted(() => vi.fn(async () => ''));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ user: { email: 'coach@example.test' }, logout }), safeAuthFailure: () => 'x' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/ui/ActionFeedback', () => ({ useFeedbackMessage: () => ['', () => {}] }));
vi.mock('../../src/classes/localDrafts', () => ({ attendanceDrafts: { read: async () => null } }));
vi.mock('../../src/observations/localDrafts', () => ({ observationDrafts: { read: async () => null } }));
import { AccountSettings } from '../../src/auth/AccountSettings';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { logout.mockClear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t) as HTMLElement | undefined;
describe('Sign out in Settings and account', () => {
  it('shows one plain Sign out and tapping it signs out this device', async () => {
    await act(async () => { root.render(<AccountSettings onBack={() => {}} />); });
    const b = btn('Sign out'); expect(b).toBeTruthy();
    await act(async () => { b!.click(); });
    await act(async () => { await Promise.resolve(); });
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
