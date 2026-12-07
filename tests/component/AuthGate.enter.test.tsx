// @vitest-environment happy-dom
// QA-DEF-1907/2206: Enter in the password field submits sign-in (v4: Enter presses the primary action).
// QA-DEF-1908/2207: the recovery screen speaks to the coach or parent, never about a "coding partner".
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const signIn = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const reset = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock('../../src/auth/client', () => ({ supabase: { auth: { signInWithPassword: signIn, resetPasswordForEmail: reset } }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: null, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {} }),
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
const enter = async (label: string) => { await act(async () => { input(label).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); };
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t) as HTMLElement;
beforeEach(async () => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); signIn.mockClear(); reset.mockClear();
  await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); });
});
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('Sign-in keyboard and recovery copy', () => {
  it('QA-DEF-1907: Enter in Password sends one sign-in request', async () => {
    await type('Email address', 'meera@creative.test');
    await type('Password', 'a long enough fictional password');
    await enter('Password');
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledWith({ email: 'meera@creative.test', password: 'a long enough fictional password' });
  });
  it('QA-DEF-1907: Enter with empty fields shows the field message and sends nothing', async () => {
    await enter('Password');
    expect(signIn).not.toHaveBeenCalled();
    expect(host.textContent).toMatch(/Enter a valid email address|Enter your password/);
  });
  it('QA-DEF-1908: the recovery screen has coach-facing copy and Enter sends the recovery email', async () => {
    await act(async () => { btn('Forgot password?').click(); });
    expect(host.textContent).not.toMatch(/coding partner/i);
    expect(host.textContent).toContain('We will email you a link to choose a new password.');
    await type('Email address', 'meera@creative.test');
    await enter('Email address');
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
