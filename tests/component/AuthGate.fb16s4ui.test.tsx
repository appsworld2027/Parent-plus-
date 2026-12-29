// @vitest-environment happy-dom
// FB16 S4b-UI (A5 #6): a coach opening an invite link sees the accept screen before anything else, with or without an academy of their own.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
const st = vi.hoisted(() => ({ academy: null as null | { id: string } }));
const refresh = vi.hoisted(() => vi.fn());
const sb = vi.hoisted(() => ({ rpc: (n: string, a: any) => (globalThis as any).__rpc(n, a), auth: { signOut: async () => ({ error: null }) } }));
vi.mock('../../src/auth/client', () => ({ supabase: sb, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: { user: { id: 'u1' } }, loading: false, academyLoading: false, recovery: false, error: '', academy: st.academy, dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: refresh, logout: async () => null, reload: () => {}, spaces: [], selectSpace: () => {} }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => <div>ACADEMY-SETUP</div> }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { INSIDE, SET_UP } from '../../src/start/parts';
beforeAll(async () => { await Promise.all([INSIDE.load(), SET_UP.load()]); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101)
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const TOKEN = 'c'.repeat(64);
let host: HTMLDivElement, root: Root;
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const mount = async () => { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => <div>WORKSPACE</div>} /></FeedbackProvider>); }); await flush(); };
const click = async (l: string) => { await act(async () => { (host.querySelector(`[aria-label="${l}"]`) as HTMLElement).click(); }); await flush(); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); refresh.mockClear(); st.academy = null; sessionStorage.clear();
  (globalThis as any).__rpc = async (n: string) => n === 'preview_coach_invite' ? { data: { academy_name: 'Sunrise Academy', class_name: null, profile: null, expires_at: 'x' }, error: null } : n === 'accept_coach_invite' ? { data: { academy_id: 'a9', academy_name: 'Sunrise Academy', profile: null }, error: null } : { data: true, error: null }; });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('FB16-S4ui-09 invite screen in the gate', () => {
  it('a stored invite shows the accept screen even for a coach with no academy yet (before academy setup)', async () => {
    sessionStorage.setItem('parentplus.coach-invite', TOKEN); await mount();
    expect(host.textContent).toContain('Sunrise Academy invited you to teach'); expect(host.textContent).not.toContain('ACADEMY-SETUP'); expect(host.textContent).not.toContain('WORKSPACE');
  });
  it('also for an owner with an academy; accept, then Continue forgets the token and reloads the shell', async () => {
    st.academy = { id: 'a1' }; sessionStorage.setItem('parentplus.coach-invite', TOKEN); await mount();
    await click('Accept and join'); await click('Continue');
    expect(sessionStorage.getItem('parentplus.coach-invite')).toBeNull(); expect(refresh).toHaveBeenCalledTimes(1); expect(host.textContent).toContain('WORKSPACE');
  });
  it('declining or closing forgets the token and carries on with the normal screen without reloading', async () => {
    st.academy = { id: 'a1' }; sessionStorage.setItem('parentplus.coach-invite', TOKEN); await mount();
    await click('Decline'); await click('Close'); expect(sessionStorage.getItem('parentplus.coach-invite')).toBeNull(); expect(host.textContent).toContain('WORKSPACE'); expect(refresh).not.toHaveBeenCalled();
  });
  it('with no stored invite the gate is unchanged', async () => { st.academy = { id: 'a1' }; await mount(); expect(host.textContent).toBe('WORKSPACE'); });
});
