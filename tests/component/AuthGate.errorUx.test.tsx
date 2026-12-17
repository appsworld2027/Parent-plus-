// @vitest-environment happy-dom
// P245 (founder escalation QA Q18): a failed sign-in or sign-up shows ONE inline message, never a popup, never before the first tap;
// a failed sign-up stays on Create account; the reconnect screen shows one calm message with no popup and no space switcher.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ session: null as null | { user: { id: string } }, loading: false, error: '' }));
const signIn = vi.hoisted(() => vi.fn());
const signUp = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({
  supabase: { rpc: async () => ({ error: null }), auth: { signInWithPassword: signIn, signUp, signOut: async () => ({ error: null }) } },
  authRedirect: () => 'https://example.test/',
}));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: state.session, loading: state.loading, academyLoading: false, academy: null, recovery: false, error: state.error, dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, reload: () => {}, logout: async () => '' }),
  safeAuthFailure: (_c: string, m: string) => `${m} Reference: PP-TEST-1`, SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => fallback }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => <nav data-testid="space-switcher">Coach space Parent space</nav> }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const M11 = 'This request could not finish. Check your connection and try again.';
let host: HTMLDivElement, root: Root;
const input = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
const type = async (label: string, value: string) => { const el = input(label); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t) as HTMLElement;
const alerts = () => host.querySelectorAll('[role=alert]').length;
const count = (needle: string) => (host.textContent ?? '').split(needle).length - 1;
async function mount() { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); }
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  signIn.mockReset(); signUp.mockReset(); state.session = null; state.loading = false; state.error = '';
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('P245 auth error UX', () => {
  it('shows no error text before the first tap', async () => {
    await mount();
    expect(host.textContent).not.toMatch(/could not finish|Action needs attention|Reference:/);
  });
  it('a failed sign-in (service 500) shows the message once and no popup', async () => {
    signIn.mockResolvedValue({ error: { status: 500, code: 'unexpected_failure', message: 'boom' } });
    await mount();
    await type('Email address', 'meera@creative.test'); await type('Password', 'a long enough fictional password');
    await act(async () => { btn('Sign in').click(); });
    expect(count(M11)).toBe(1);
    expect(alerts()).toBe(1);
    expect(host.textContent).not.toContain('Action needs attention');
  });
  it('a failed sign-up stays on Create account, shows the message once and no popup', async () => {
    signUp.mockResolvedValue({ error: { status: 500, code: 'unexpected_failure', message: 'boom' } });
    await mount();
    await act(async () => { btn('Create an account').click(); });
    await type('Email address', 'meera@creative.test'); await type('Password', 'a long enough fictional password'); await type('Confirm password', 'a long enough fictional password');
    await act(async () => { btn('Create account').click(); });
    expect(count(M11)).toBe(1);
    expect(alerts()).toBe(1);
    expect(host.textContent).toContain('Create your account');
    expect(host.textContent).not.toContain('Welcome back');
    expect(host.textContent).not.toContain('Action needs attention');
  });
  it('the sign-up screen survives the gate re-mounting the form (loading flash) and does not fall back to sign-in', async () => {
    await mount();
    await act(async () => { btn('Create an account').click(); });
    state.loading = true; await mount();
    state.loading = false; await mount();
    expect(host.textContent).toContain('Create your account');
  });
  it('a failure message restored from the session (unverified account) is announced once', async () => {
    state.error = 'Verify your email first. Reference: PP-TEST-3';
    await mount();
    expect(alerts()).toBe(1);
  });
  it('the reconnect screen shows one calm message: no popup, no space switcher, error text once', async () => {
    state.session = { user: { id: 'u1' } }; state.error = 'Your workspace could not be loaded. Check your connection and retry. Reference: PP-TEST-2';
    await mount();
    expect(count('Let’s reconnect.')).toBe(1);
    expect(count('Your workspace could not be loaded.')).toBe(1);
    expect(alerts()).toBe(1);
    expect(host.textContent).not.toContain('Account needs attention');
    expect(host.querySelector('[data-testid=space-switcher]')).toBeNull();
  });
});
