// @vitest-environment happy-dom
// FB16 UX onboarding (founder qxXr6z9CPjeW): the browser location prompt fires by itself at Create account and at Sign in; never blocks, never at a refused form.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ module: 'coach' as 'coach' | 'parent', recovery: false, session: null as null | { user: { id: string } }, client: true, academy: null as null | { id: string } }));
const signIn = vi.hoisted(() => vi.fn());
const update = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const rpc = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const reset = vi.hoisted(() => vi.fn(async (): Promise<{ error: unknown }> => ({ error: null })));
vi.mock('../../src/auth/client', () => ({
  get supabase() { return state.client ? { rpc, auth: { signInWithPassword: signIn, resetPasswordForEmail: reset, updateUser: update, signOut: async () => ({ error: null }) } } : null; },
  authRedirect: () => 'https://example.test/',
}));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: state.module, session: state.session, loading: false, academyLoading: false, recovery: state.recovery, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, logout: async () => '', academy: state.academy }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const store = vi.hoisted(() => new Map<string, string>());
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => store.get(k) ?? null, setItem: async (k: string, v: string) => { store.set(k, v); }, removeItem: async (k: string) => { store.delete(k); } } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => fallback }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { AuthGate } from '../../src/auth/AuthGate';
import { askLocationOnce, noteSetupFinished } from '../../src/onboarding/location';
import { deviceStorage } from '../../src/deviceStorage';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const input = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
const type = async (label: string, value: string) => {
  const el = input(label);
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
};
const keyEnter = (label: string) => input(label).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t) as HTMLElement;
async function mount() { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); }
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  store.clear(); signIn.mockReset(); update.mockClear(); reset.mockReset(); reset.mockResolvedValue({ error: null }); state.module = 'coach'; state.recovery = false; state.session = null; state.client = true; state.academy = null;
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

const geo = vi.fn((_ok: (p: unknown) => void, no: () => void) => no());
beforeEach(() => { geo.mockClear(); Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: geo } }); });
describe('FB16 UX location prompt at Sign in and Create account', () => {
  it('LOC-1 Sign in asks the browser for location once, even when it is refused, and still signs in', async () => {
    signIn.mockResolvedValue({ error: null });
    await mount(); await type('Email address', 'meera@creative.test'); await type('Password', 'a long enough fictional password');
    await act(async () => { btn('Sign in').click(); }); await act(async () => {});
    expect(geo).toHaveBeenCalledTimes(1); expect(signIn).toHaveBeenCalledTimes(1);
  });
  it('LOC-2 a refused form (empty fields) does not ask', async () => {
    await mount(); await act(async () => { btn('Sign in').click(); });
    expect(geo).not.toHaveBeenCalled();
  });
  it('LOC-3 Create account asks too', async () => {
    await mount(); await act(async () => { btn('Create an account').click(); });
    await type('Email address', 'meera@creative.test'); await type('Password', 'abcdef'); await type('Confirm password', 'abcdef');
    await act(async () => { btn('Create account').click(); }); await act(async () => {});
    expect(geo).toHaveBeenCalledTimes(1);
  });
  it('LOC-4 an earlier answer on this device means no second prompt at the next Sign in', async () => {
    signIn.mockResolvedValue({ error: null }); store.set('pp.location.v1', JSON.stringify({ state: 'denied' }));
    await mount(); await type('Email address', 'meera@creative.test'); await type('Password', 'a long enough fictional password');
    await act(async () => { btn('Sign in').click(); }); await act(async () => {});
    expect(geo).not.toHaveBeenCalled();
  });
  it('LOC-5 a browser that never answers never holds up sign-in (the ask is not awaited)', async () => {
    geo.mockImplementationOnce(() => {}); // never calls back
    signIn.mockResolvedValue({ error: null });
    await mount(); await type('Email address', 'meera@creative.test'); await type('Password', 'a long enough fictional password');
    await act(async () => { btn('Sign in').click(); }); await act(async () => {});
    expect(geo).toHaveBeenCalledTimes(1); expect(signIn).toHaveBeenCalledTimes(1);
  });
  it('LOC-6 a signed-in user with an academy: coordinates already stored are replaced by the asked marker', async () => {
    store.set('pp.location.v1', JSON.stringify({ state: 'granted', lat: 12.97, lng: 77.59 }));
    state.session = { user: { id: 'u1' } }; state.academy = { id: 'a1' };
    await mount(); await act(async () => {});
    expect(store.get('pp.location.v1')).toBe(JSON.stringify({ state: 'asked' }));
  });
  it('LOC-7 a signed-in user with an academy: an answer that arrives later is stored as asked, never as coordinates', async () => {
    state.session = { user: { id: 'u1' } }; state.academy = { id: 'a1' };
    await mount(); await act(async () => {});
    await act(async () => { await askLocationOnce(deviceStorage as never, async () => ({ lat: 12.97, lng: 77.59 })); });
    expect(store.get('pp.location.v1')).toBe(JSON.stringify({ state: 'asked' }));
    noteSetupFinished(false);
  });
});
