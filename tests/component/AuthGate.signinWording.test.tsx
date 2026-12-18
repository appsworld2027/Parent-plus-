// @vitest-environment happy-dom
// Contract PR ai/contract-signin-wording: sign-in wording and the support reference behind a Details fold.
// (header kept from P245) (founder escalation QA Q18): a failed sign-in or sign-up shows ONE inline message, never a popup, never before the first tap;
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
  safeAuthFailure: (_c: string, m: string) => (m === 'Wrong email or password' ? m : `${m} Reference: PP-TEST-1`), SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => fallback }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => <nav data-testid="space-switcher">Coach space Parent space</nav> }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const M11 = 'We could not reach the server, please try again';
const M8 = 'Wrong email or password';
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


const details = () => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === 'Details') as HTMLElement | undefined;
async function signInWith(error: unknown) {
  signIn.mockResolvedValue({ error });
  await mount();
  await type('Email address', 'meera@creative.test'); await type('Password', 'a long enough fictional password');
  await act(async () => { btn('Sign in').click(); });
}
describe('sign-in wording and the Details fold', () => {
  it('a wrong password says "Wrong email or password" and shows no reference and no Details', async () => {
    await signInWith({ status: 400, code: 'invalid_credentials', message: 'Invalid login credentials' });
    expect(count(M8)).toBe(1);
    expect(host.textContent).not.toContain('Reference:');
    expect(details()).toBeUndefined();
    expect(alerts()).toBe(1);
  });
  it('a server failure says the new sentence, hides the reference behind a collapsed Details button, and expands on tap', async () => {
    await signInWith({ status: 500, code: 'unexpected_failure', message: 'boom' });
    expect(count(M11)).toBe(1);
    expect(host.textContent).not.toContain('Reference:');
    expect(host.textContent).not.toContain('PP-TEST-1');
    const d = details()!;
    expect(d).toBeTruthy();
    expect(d.getAttribute('aria-expanded')).toBe('false');
    await act(async () => { d.click(); });
    expect(details()!.getAttribute('aria-expanded')).toBe('true');
    expect(host.textContent).toContain('Reference: PP-TEST-1');
    expect(count(M11)).toBe(1);
    await act(async () => { details()!.click(); });
    expect(host.textContent).not.toContain('PP-TEST-1');
  });
  it('the fold sits inside the single announced alert so a screen reader hears the message first', async () => {
    await signInWith({ status: 500, code: 'unexpected_failure', message: 'boom' });
    expect(alerts()).toBe(1);
    const alert = host.querySelector('[role=alert]')!;
    expect(alert.textContent).toContain(M11);
    expect(alert.textContent).not.toContain('PP-TEST-1');
  });
  it('a lost connection (thrown request) also reads the new sentence', async () => {
    signIn.mockRejectedValue(new TypeError('Failed to fetch'));
    await mount();
    await type('Email address', 'meera@creative.test'); await type('Password', 'a long enough fictional password');
    await act(async () => { btn('Sign in').click(); });
    expect(count(M11)).toBe(1);
  });
});
