// @vitest-environment happy-dom
// V6-XSC-07 reconnect, 09 assistant access and 11 crash: the earlier pages' words and rules, in the V6 look. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const auth = vi.hoisted(() => ({ logout: vi.fn(), reload: vi.fn(), error: '', module: 'coach' }));
const drafts = vi.hoisted(() => ({ attendance: null as unknown }));
const kit = vi.hoisted(() => ({ broken: false }));
vi.mock('../../src/auth/client', () => ({ supabase: null, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => null, forgetCoachInvite: () => {} }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/classes/localDrafts', async actual => ({ ...await actual<object>(), attendanceDrafts: { read: async () => drafts.attendance } }));
vi.mock('../../src/observations/localDrafts', async actual => ({ ...await actual<object>(), observationDrafts: { read: async () => null } }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: auth.module, session: { user: { id: 'u1' } }, academy: null, loading: false, academyLoading: false, recovery: false, error: auth.error, dismissError: () => {}, refreshAcademy: () => {}, reload: auth.reload, logout: auth.logout }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'Your session ended. Please sign in again.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.mock('../../src/ui/v6/kit', async actual => { const real = await actual<Record<string, any>>(); return { ...real, Logo: (p: object) => { if (kit.broken) throw new Error('fictional'); return React.createElement(real.Logo, p); } }; });
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
import { ErrorBoundary } from '../../src/ErrorBoundary';
import { AuthGate } from '../../src/auth/AuthGate';
import { AssistantGate } from '../../src/staff/AssistantGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => document.querySelector(`[aria-label="${l}"]`) as HTMLElement | null, at = (id: string) => host.querySelector(`[data-testid="${id}"]`), text = () => document.body.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const mount = async (n: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider>{n}</FeedbackProvider>); }); await tick(); };
beforeEach(() => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; Object.assign(auth, { error: '', module: 'coach' }); drafts.attendance = null; kit.broken = false; for (const f of [auth.logout, auth.reload]) f.mockReset(); auth.logout.mockResolvedValue(null);
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Reconnect (V6-XSC-07)', () => {
  const NO_NET = 'We could not reach Coach Plus. Check your connection.';
  it('says why, never shows an empty workspace, and Retry asks again once', async () => {
    let done!: () => void; auth.error = NO_NET; auth.reload.mockReturnValue(new Promise<void>(r => { done = r; })); await mount(<AuthGate render={() => <div>WORKSPACE</div>} />);
    expect(at('v6-reconnect')).toBeTruthy(); expect(text()).toContain('Let’s reconnect.'); expect(text()).toContain('Your classes are not shown as empty while we cannot check them.'); expect(text()).toContain(NO_NET); expect(text()).not.toContain('WORKSPACE'); expect(el('Sign in')).toBeNull();
    await click('Retry'); expect(text()).toContain('Retrying…'); await click('Retry'); expect(auth.reload).toHaveBeenCalledTimes(1); await act(async () => { done(); }); await tick(); expect(text()).not.toContain('Retrying…');
  });
  it('an ended session offers Sign in, not Retry, and never the raw error; Back signs out and keeps drafts', async () => {
    auth.error = 'Unauthorized: jwt expired'; await mount(<AuthGate render={() => null} />);
    expect(text()).toContain('Your session ended. Please sign in again.'); expect(text()).not.toMatch(/jwt|Unauthorized/); expect(el('Retry')).toBeNull();
    await click('Sign in'); await click('Back'); expect(auth.logout.mock.calls).toEqual([[{ keepDrafts: true }], [{ keepDrafts: true }]]);
  });
  const line = (on: boolean) => { vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(on); return act(async () => { window.dispatchEvent(new Event(on ? 'online' : 'offline')); }); };
  it('when the connection returns it tries again by itself, once (QA-DEF-13584)', async () => {
    auth.error = NO_NET; auth.reload.mockResolvedValue(undefined); vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false); await mount(<AuthGate render={() => null} />); expect(auth.reload).not.toHaveBeenCalled(); await line(true); await tick(); expect(auth.reload).toHaveBeenCalledTimes(1);
  });
  it('an ended session is not tried again by itself', async () => { auth.error = 'Unauthorized: jwt expired'; vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false); await mount(<AuthGate render={() => null} />); await line(true); await tick(); expect(auth.reload).not.toHaveBeenCalled(); });
  it('says that saved work waits on this phone, and only for this coach (QA-DEF-13584)', async () => {
    const item = (owner: string) => JSON.stringify([{ id: 'i1', kind: 'attendance', key: 's1', owner, academy: 'a1', at: Date.now(), tried: false, before: [], data: {} }]), WAITS = 'What you saved on this phone is still here. It is sent once you are connected.';
    for (const area of [localStorage, sessionStorage]) area.setItem('parentplus.outbox.v1', item('u2')); auth.error = NO_NET; await mount(<AuthGate render={() => null} />); expect(text()).not.toContain('What you saved');
    await act(async () => { root.unmount(); }); root = createRoot(host); for (const area of [localStorage, sessionStorage]) area.setItem('parentplus.outbox.v1', item('u1')); await mount(<AuthGate render={() => null} />); expect(text()).toContain(WAITS); localStorage.clear(); sessionStorage.clear();
  });
  it('Back asks before signing out, because signing in again needs a connection (QA-DEF-13508)', async () => {
    auth.error = NO_NET; await mount(<AuthGate render={() => null} />); await click('Back'); expect(auth.logout).not.toHaveBeenCalled(); expect(text()).toContain('Sign out?'); expect(text()).toContain('You need a connection to sign in again.');
    await click('Stay here'); expect(auth.logout).not.toHaveBeenCalled(); await click('Back'); await click('Sign out'); expect(auth.logout.mock.calls).toEqual([[{ keepDrafts: true }]]);
  });
  it('the parent app and the switch keep the earlier page', async () => {
    auth.error = NO_NET; auth.module = 'parent'; await mount(<AuthGate render={() => null} />); expect(at('v6-reconnect')).toBeNull(); expect(text()).toContain('Let’s reconnect.');
    auth.module = 'coach'; process.env.EXPO_PUBLIC_COACH_V6 = 'off'; await mount(<AuthGate render={() => <i />} />); expect(at('v6-reconnect')).toBeNull(); expect(text()).toContain('Let’s reconnect.');
  });
});
describe('Assistant access (V6-XSC-09)', () => {
  const gate = (answer: () => Promise<unknown>, token: string | null = null) => mount(<AssistantGate client={{ rpc: async (n: string) => n === 'assistant_my_access' ? answer() : { data: null, error: { message: 'x' } } } as any} takeToken={() => token} fallback={<div>SETUP</div>} />);
  it('checking shows neither setup nor a class', async () => { await gate(() => new Promise(() => {})); expect(at('v6-opening')).toBeTruthy(); expect(at('v6-loading')).toBeTruthy(); expect(text()).not.toContain('SETUP'); });
  it('a failed check offers another try or signing out, never setup; the next try can pass', async () => {
    let fail = true; await gate(async () => fail ? { data: null, error: { message: 'x' } } : { data: null, error: null });
    expect(text()).toContain('Your access could not be checked. Nothing was changed.'); expect(text()).not.toContain('SETUP'); expect(el('Sign out')).toBeTruthy(); fail = false; await click('Try again'); expect(text()).toContain('SETUP');
  });
  it('an invitation that was not accepted says why above setup', async () => { await gate(async () => ({ data: null, error: null }), 'fictional-token'); expect(at('v6-invite-note')!.querySelector('[role=alert]')!.textContent).toBeTruthy(); expect(text()).toContain('SETUP'); });
  it('Sign out asks first while attendance on this phone was not sent', async () => {
    drafts.attendance = { any: 1 }; await gate(async () => ({ data: null, error: { message: 'x' } })); await click('Sign out');
    expect(auth.logout).not.toHaveBeenCalled(); expect(text()).toContain('Remove unsent device drafts and sign out?'); expect(text()).toContain('Unsent on this device:');
    await click('Keep editing'); expect(auth.logout).not.toHaveBeenCalled(); await click('Sign out'); await click('Remove drafts and sign out'); expect(auth.logout).toHaveBeenCalledTimes(1);
  });
});
describe('Crash (V6-XSC-11)', () => {
  let bad = true; const Screen = () => { if (bad) throw new Error('fictional private text'); return <div>FINE</div>; };
  beforeEach(() => { bad = true; vi.spyOn(console, 'error').mockImplementation(() => {}); });
  it('shows a reference, never the raw error, and Try again reopens the screen', async () => {
    await mount(<ErrorBoundary coach><Screen /></ErrorBoundary>); expect(at('v6-crash')).toBeTruthy(); expect(text()).toContain('Let’s reopen this screen'); expect(text()).toMatch(/Error reference: PP-/); expect(text()).not.toContain('fictional private');
    bad = false; await click('Try again'); expect(text()).toBe('FINE');
  });
  it('when the V6 parts are what failed, the plain page is left and still works', async () => {
    kit.broken = true; await mount(<ErrorBoundary coach><Screen /></ErrorBoundary>); expect(at('v6-crash')).toBeNull(); expect(text()).toContain('Let’s reopen this screen'); expect(text()).toMatch(/Error reference: PP-/);
    bad = false; await act(async () => { [...host.querySelectorAll('[role=button]')].find(b => b.textContent === 'Try again')!.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await tick(); expect(text()).toBe('FINE');
  });
  it('the parent app keeps its own page', async () => { await mount(<ErrorBoundary><Screen /></ErrorBoundary>); expect(at('v6-crash')).toBeNull(); expect(text()).toContain('Let’s reopen this screen'); });
});
