// @vitest-environment happy-dom
// P101 Batch A (P28 review of #324): recovery vs new-password copy, no "coding partner" copy,
// and a ref-based double-submit guard so two quick Enter presses send one sign-in request.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi, beforeAll } from 'vitest';
const state = vi.hoisted(() => ({ module: 'coach' as 'coach' | 'parent', recovery: false, session: null as null | { user: { id: string } }, client: true }));
const signIn = vi.hoisted(() => vi.fn());
const update = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const rpc = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const reset = vi.hoisted(() => vi.fn(async (): Promise<{ error: unknown }> => ({ error: null })));
vi.mock('../../src/auth/client', () => ({
  get supabase() { return state.client ? { rpc, auth: { signInWithPassword: signIn, resetPasswordForEmail: reset, updateUser: update, signOut: async () => ({ error: null }) } } : null; },
  authRedirect: () => 'https://example.test/',
}));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: state.module, session: state.session, loading: false, academyLoading: false, recovery: state.recovery, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, logout: async () => '' }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => fallback }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; }); // StickyActionBar (ONB W1) reads the insets context
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { INSIDE, SET_UP } from '../../src/start/parts';
beforeAll(async () => { await Promise.all([INSIDE.load(), SET_UP.load()]); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101)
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
  signIn.mockReset(); update.mockClear(); reset.mockReset(); reset.mockResolvedValue({ error: null }); state.module = 'coach'; state.recovery = false; state.session = null; state.client = true;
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
  it('QA-DEF-1909: a refused recovery address gets the same neutral message as success, never a connection error', async () => {
    await mount();
    await act(async () => { btn('Forgot password?').click(); });
    await type('Email address', 'owner@example.test');
    reset.mockResolvedValue({ error: { code: 'email_address_invalid', status: 400 } });
    await act(async () => { btn('Send recovery email').click(); });
    expect(host.textContent).toContain('If an account exists, a recovery email will arrive.');
    expect(host.textContent).not.toMatch(/could not reach the server/);
  });
  for (const module of ['coach', 'parent'] as const) it(`QA-DEF-2106: ${module} sign-up copy does not promise an email check while confirmation is off (DEBT-21)`, async () => {
    state.module = module;
    await mount();
    await act(async () => { btn('Create an account').click(); });
    expect(host.textContent).not.toMatch(/verify your email/i);
    // Founder 16 Dec: onboarding milestones are not announced on the sign-up screen; the copy is short and plain.
    expect(host.textContent).toContain('Create your account');
    expect(host.textContent).not.toMatch(/then set up|workspace/i);
  });
  it('FB16-A6: workspace setup never shows or asks for time zone or currency (defaults IST and INR are applied silently)', async () => {
    state.session = { user: { id: 'u1' } };
    await mount();
    expect(host.textContent).toContain('Your teaching profile');
    expect(host.textContent).not.toMatch(/INR|Asia\/Kolkata|time zone|currency/i);
  });
  it('FB16-A1: the sign-up hint asks for at least 6 characters', async () => {
    await mount();
    await act(async () => { btn('Create an account').click(); });
    expect(host.textContent).toContain('At least 6 characters.');
    expect(host.textContent).not.toContain('15 characters');
  });
  it('QA-DEF-2414: a sign-in that fails at the network level is retried once before any error shows', async () => {
    signIn.mockResolvedValueOnce({ error: { message: 'Failed to fetch', status: 0 } }).mockResolvedValueOnce({ error: null });
    await mount();
    await type('Email address', 'meera@creative.test');
    await type('Password', 'a long enough fictional password');
    await act(async () => { btn('Sign in').click(); await new Promise(r => setTimeout(r, 1000)); });
    expect(signIn).toHaveBeenCalledTimes(2);
    expect(host.textContent).not.toMatch(/could not reach the server/);
  });
  it('QA-DEF-2414: a wrong password is never retried', async () => {
    signIn.mockResolvedValue({ error: { code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' } });
    await mount();
    await type('Email address', 'meera@creative.test');
    await type('Password', 'a long enough fictional password');
    await act(async () => { btn('Sign in').click(); await new Promise(r => setTimeout(r, 1000)); });
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('Wrong email or password');
  });
  it('QA-DEF-2802: after five wrong passwords in a row the app waits before sending another sign-in', async () => {
    signIn.mockResolvedValue({ error: { code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' } });
    await mount();
    await type('Email address', 'meera@creative.test');
    await type('Password', 'a long enough fictional password');
    for (let i = 0; i < 5; i++) await act(async () => { btn('Sign in').click(); });
    expect(signIn).toHaveBeenCalledTimes(5);
    await act(async () => { btn('Sign in').click(); });
    expect(signIn).toHaveBeenCalledTimes(5);
    expect(host.textContent).toContain('Too many attempts. Please wait a little before trying again.');
  });
});
