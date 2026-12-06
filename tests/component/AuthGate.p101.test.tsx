// @vitest-environment happy-dom
// P101 Batch A (P28 review of #324): recovery vs new-password copy, no "coding partner" copy,
// and a ref-based double-submit guard so two quick Enter presses send one sign-in request.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ recovery: false, session: null as null | { user: { id: string } }, client: true }));
const signIn = vi.hoisted(() => vi.fn());
const update = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock('../../src/auth/client', () => ({
  get supabase() { return state.client ? { auth: { signInWithPassword: signIn, resetPasswordForEmail: async () => ({ error: null }), updateUser: update, signOut: async () => ({ error: null }) } } : null; },
  authRedirect: () => 'https://example.test/',
}));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: state.session, loading: false, academyLoading: false, recovery: state.recovery, error: '', dismissError: () => {}, finishRecovery: () => {}, logout: async () => '' }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => null }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { AuthGate } from '../../src/auth/AuthGate';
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
  signIn.mockReset(); update.mockClear(); state.recovery = false; state.session = null; state.client = true;
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('Auth copy and double submit (P101 Batch A)', () => {
  it('the new-password screen does not promise an email link; the recovery screen does', async () => {
    state.recovery = true; state.session = { user: { id: 'u1' } };
    await mount();
    expect(host.textContent).toContain('Choose a new password.');
    expect(host.textContent).not.toContain('We will email you a link');
    expect(host.textContent).toContain('Enter your new password twice to finish resetting it.');
  });
  it('the forgot-password screen still explains the email link', async () => {
    await mount();
    await act(async () => { btn('Forgot password?').click(); });
    expect(host.textContent).toContain('We will email you a link to choose a new password.');
  });
  it('a missing project connection shows coach-facing copy, never "coding partner"', async () => {
    state.client = false;
    await mount();
    await type('Email address', 'meera@creative.test');
    await type('Password', 'a long enough fictional password');
    await act(async () => { btn('Sign in').click(); });
    expect(host.textContent).not.toMatch(/coding partner/i);
    expect(host.textContent).toContain('Sign-in is not available right now. Please contact support.');
  });
  it('two Enter presses before the first request settles send one sign-in request', async () => {
    let settle: (v: { error: null }) => void = () => {};
    signIn.mockImplementation(() => new Promise(resolve => { settle = resolve; }));
    await mount();
    await type('Email address', 'meera@creative.test');
    await type('Password', 'a long enough fictional password');
    await act(async () => { keyEnter('Password'); keyEnter('Password'); });
    expect(signIn).toHaveBeenCalledTimes(1);
    await act(async () => { settle({ error: null }); });
    await act(async () => { keyEnter('Password'); });
    expect(signIn).toHaveBeenCalledTimes(2);
  });
});
