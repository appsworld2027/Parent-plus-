// @vitest-environment happy-dom
// FB16 S5 A1: "Continue with Google" shows on sign-in and sign-up only when the flag allows it, and never blocks the rest.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const flag = vi.hoisted(() => ({ on: true }));
const oauth = vi.hoisted(() => vi.fn(async (_a: unknown) => ({ data: { url: 'https://accounts.google.com/o/oauth2/v2/auth' }, error: null as unknown })));
const opened = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({ supabase: { auth: { signInWithPassword: vi.fn(), signInWithOAuth: oauth } }, authRedirect: () => 'https://example.test/auth/callback' }));
vi.mock('../../src/auth/googleAuth', async importOriginal => ({ ...(await importOriginal<typeof import('../../src/auth/googleAuth')>()), isGoogleAuthOn: () => flag.on }));
vi.mock('../../src/auth/googleOpen', () => ({ openExternal: opened }));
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
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t) as HTMLElement | undefined;
const press = async (t: string) => { await act(async () => { btn(t)!.click(); }); await act(async () => { await Promise.resolve(); }); };
const mount = async () => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); oauth.mockClear(); opened.mockClear();
  await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); };
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('Continue with Google', () => {
  beforeEach(() => { flag.on = true; });
  it('shows on sign-in and on sign-up when the flag is on', async () => {
    await mount();
    expect(btn('Continue with Google')).toBeTruthy();
    await press('Create an account');
    expect(btn('Continue with Google')).toBeTruthy();
  });
  it('is hidden everywhere when the flag is off, and the password form still works', async () => {
    flag.on = false; await mount();
    expect(btn('Continue with Google')).toBeUndefined();
    expect(btn('Sign in')).toBeTruthy();
    await press('Create an account');
    expect(btn('Continue with Google')).toBeUndefined();
    expect(btn('Create account')).toBeTruthy();
  });
  it('is not offered on the recovery screens', async () => {
    await mount(); await press('Forgot password?');
    expect(btn('Continue with Google')).toBeUndefined();
  });
  it('tapping it starts the Google sign-in and opens the provider page', async () => {
    await mount(); await press('Continue with Google');
    expect(oauth).toHaveBeenCalledTimes(1);
    expect(opened).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/v2/auth');
  });
  it('a provider failure shows one neutral message and keeps the form usable', async () => {
    oauth.mockResolvedValueOnce({ data: { url: '' }, error: { code: 'provider_disabled' } });
    await mount(); await press('Continue with Google');
    expect(host.textContent).toContain('Google sign-in is not available right now.');
    expect(btn('Sign in')).toBeTruthy();
  });
});
