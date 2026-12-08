// @vitest-environment happy-dom
// QA-DEF-3801 + P28 review of #381, at the AuthProvider level: a 401 from the data APIs leads to ONE server check per burst;
// the device signs out (M18) only on 401/403/missing session AND only when it had a session; offline keeps the session;
// a signed-out visitor is never checked or shown M18. Fictional ids only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const sb = vi.hoisted(() => {
  const state: { cb: null | ((e: string, s: unknown) => void); session: unknown } = { cb: null, session: null };
  const chain: any = { select: () => chain, eq: () => chain, abortSignal: () => chain, maybeSingle: async () => ({ data: null, error: null }), limit: () => chain, order: () => chain, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
  const auth = {
    onAuthStateChange: vi.fn((cb: (e: string, s: unknown) => void) => { state.cb = cb; return { data: { subscription: { unsubscribe: () => {} } } }; }),
    getSession: vi.fn(async () => ({ data: { session: state.session }, error: null })),
    getUser: vi.fn(async (): Promise<any> => ({ data: { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' } }, error: null })),
    signOut: vi.fn(async () => { state.cb?.('SIGNED_OUT', null); return { error: null }; }),
    exchangeCodeForSession: vi.fn(), startAutoRefresh: vi.fn(), stopAutoRefresh: vi.fn(),
  };
  return { state, auth, client: { auth, from: () => chain, rpc: async () => ({ data: null, error: null }) } };
});
vi.mock('../../src/auth/client', () => ({ supabase: sb.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
import { AuthProvider, SESSION_ENDED, useAuth } from '../../src/auth/AuthProvider';
import { reportSessionRejected } from '../../src/auth/sessionSignals';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
function Probe() { const a = useAuth(); return <div data-testid="probe">{a.session ? 'in' : 'out'}|{a.error}</div>; }
const flush = async () => { for (let i = 0; i < 15; i++) await act(async () => { await Promise.resolve(); }); };
const probe = () => host.querySelector('[data-testid=probe]')!.textContent ?? '';
const REFUSED = { data: { user: null }, error: { status: 401, name: 'AuthApiError' } };
let base = 0; // getUser calls AuthProvider makes on its own at mount (account check); only later calls count here
const checks = () => sb.auth.getUser.mock.calls.length - base;
async function mount(session: unknown) {
  sb.state.session = session;
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><AuthProvider><Probe /></AuthProvider></FeedbackProvider>); });
  await flush(); base = sb.auth.getUser.mock.calls.length;
}
const SESSION = { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' }, access_token: 't' };
beforeEach(() => { sb.auth.getUser.mockClear(); sb.auth.signOut.mockClear(); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('AuthProvider and a refused request (QA-DEF-3801)', () => {
  it('with a session: one server check for a burst of 401s, then local sign-out and M18', async () => {
    await mount(SESSION); expect(probe().startsWith('in')).toBe(true);
    sb.auth.getUser.mockResolvedValueOnce(REFUSED);
    await act(async () => { reportSessionRejected(); reportSessionRejected(); reportSessionRejected(); }); await flush();
    expect(checks()).toBe(1);
    expect(sb.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(probe()).toBe(`out|${SESSION_ENDED}`);
  });
  it('a 403 or a missing session also signs out', async () => {
    await mount(SESSION); sb.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: { name: 'AuthSessionMissingError' } }); await act(async () => { reportSessionRejected(); }); await flush();
    expect(sb.auth.signOut).toHaveBeenCalledTimes(1);
  });
  it('offline (no status) or a thrown check keeps the session and shows nothing', async () => {
    await mount(SESSION); sb.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: { name: 'AuthRetryableFetchError', status: 0 } }); await act(async () => { reportSessionRejected(); }); await flush();
    sb.auth.getUser.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await act(async () => { reportSessionRejected(); }); await flush();
    expect(sb.auth.signOut).not.toHaveBeenCalled(); expect(probe()).toBe('in|');
  });
  it('a server that still knows the user keeps the session', async () => {
    await mount(SESSION); sb.auth.getUser.mockResolvedValueOnce({ data: { user: { id: 'u' } }, error: null }); await act(async () => { reportSessionRejected(); }); await flush();
    expect(sb.auth.signOut).not.toHaveBeenCalled();
  });
  it('a signed-out visitor is never checked and never shown M18', async () => {
    await mount(null); await act(async () => { reportSessionRejected(); }); await flush();
    expect(checks()).toBe(0); expect(sb.auth.signOut).not.toHaveBeenCalled();
    expect(probe()).toBe('out|');
  });
});
