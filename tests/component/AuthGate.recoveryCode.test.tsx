// @vitest-environment happy-dom
// FB16-S5 A3 (S5-A3-01..03): recovery by a 6-digit code from the email, additive to the link. Neutral wording, no code in logs.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const reset = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const verify = vi.hoisted(() => vi.fn(async (_a: unknown) => ({ error: null as unknown })));
vi.mock('../../src/auth/client', () => ({ supabase: { auth: { signInWithPassword: vi.fn(), resetPasswordForEmail: reset, verifyOtp: verify } }, authRedirect: () => 'https://example.test/' }));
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
const input = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement | null;
const type = async (label: string, value: string) => {
  const el = input(label)!;
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
};
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t) as HTMLElement | undefined;
const press = async (t: string) => { await act(async () => { btn(t)!.click(); }); await act(async () => { await Promise.resolve(); }); };
beforeEach(async () => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); reset.mockClear(); verify.mockClear(); verify.mockResolvedValue({ error: null });
  await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); });
  await press('Forgot password?');
});
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('Recovery by code', () => {
  it('before an email is sent there is no code field (the link screen is unchanged)', () => {
    expect(btn('Enter the code from the email')).toBeUndefined();
    expect(input('Recovery code')).toBeNull();
  });
  it('after Send recovery email the neutral message stays and a code entry is offered', async () => {
    await type('Email address', 'meera.fb16@example.test');
    await press('Send recovery email');
    expect(reset).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('If an account exists, a recovery email will arrive.');
    expect(btn('Enter the code from the email')).toBeTruthy();
  });
  it('a 6-digit code is verified for that email', async () => {
    await type('Email address', 'meera.fb16@example.test');
    await press('Send recovery email'); await press('Enter the code from the email');
    await type('Recovery code', '123456'); await press('Verify code');
    expect(verify).toHaveBeenCalledWith({ email: 'meera.fb16@example.test', token: '123456', type: 'recovery' });
  });
  it('a wrong code shows one neutral message and keeps the entries', async () => {
    verify.mockResolvedValue({ error: { code: 'otp_expired', status: 403 } });
    await type('Email address', 'meera.fb16@example.test');
    await press('Send recovery email'); await press('Enter the code from the email');
    await type('Recovery code', '654321'); await press('Verify code');
    expect(host.textContent).toContain('That code did not work.');
    expect(input('Recovery code')!.value).toBe('654321');
    expect(host.textContent).not.toContain('Choose a new password');
  });
  it('a short code never reaches the service', async () => {
    await type('Email address', 'meera.fb16@example.test');
    await press('Send recovery email'); await press('Enter the code from the email');
    await type('Recovery code', '123'); await press('Verify code');
    expect(verify).not.toHaveBeenCalled();
    expect(host.textContent).toContain('That code did not work.');
  });
});
