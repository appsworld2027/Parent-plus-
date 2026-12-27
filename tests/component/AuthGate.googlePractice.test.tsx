// @vitest-environment happy-dom
// Sign up with Google, simulated: V6's tag, a practice account, and never the real provider (founder, 24 Dec 2026). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const signUp = vi.hoisted(() => vi.fn());
const oauth = vi.hoisted(() => vi.fn());
const invite = vi.hoisted(() => ({ token: null as string | null }));
vi.mock('../../src/auth/client', () => ({ supabase: { auth: { signUp, signInWithOAuth: oauth } }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/visit', () => ({ readVisit: async () => 'first', markVisited: async () => {} }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => invite.token, forgetCoachInvite: () => {} }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ module: 'coach', session: null, academy: null, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {} }), safeAuthFailure: (_: string, m: string) => m, SESSION_ENDED: 'ended', LINK_UNUSABLE: 'unusable' }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => null }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { AuthGate } from '../../src/auth/AuthGate';
import { isPractice } from '../../src/auth/googleAuth';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.getAttribute('aria-label') === t || e.textContent === t) as HTMLElement | undefined, press = (t: string) => act(async () => { btn(t)!.click(); });
const NAME = 'Sign up with Google SIMULATED';
beforeEach(async () => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; process.env.EXPO_PUBLIC_GOOGLE_AUTH = 'simulated'; signUp.mockReset(); oauth.mockReset(); invite.token = null; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); if (btn('Get started')) await press('Get started'); });
afterEach(() => { act(() => root.unmount()); host.remove(); delete process.env.EXPO_PUBLIC_GOOGLE_AUTH; });
it('one tap makes one practice account and says what it is; Google is never asked', async () => {
  signUp.mockResolvedValue({ data: { session: {} }, error: null }); expect(btn(NAME)).toBeTruthy();
  await act(async () => { btn(NAME)!.click(); btn(NAME)!.click(); });
  expect(signUp).toHaveBeenCalledTimes(1); expect(oauth).not.toHaveBeenCalled(); expect(host.textContent).toContain('This is a practice account');
});
it('a refusal keeps the form and says to use e-mail', async () => {
  signUp.mockResolvedValue({ data: null, error: { code: 'signup_disabled' } }); await press(NAME); expect(host.textContent).toContain('Google sign-in is not available right now.'); expect(btn('Create account')).toBeTruthy();
});
it('Sign in does not offer it: a practice account cannot be opened again', async () => { await press('Sign in'); expect(host.textContent).not.toContain('Google'); });
it('an invitation is never spent on a practice account', async () => { invite.token = 'invitation'; await press('Sign in'); await press('Create account'); expect(btn('Create account')).toBeTruthy(); expect(host.textContent).not.toContain('Google'); });
it('the mark is read from the account, and nothing else counts as practice', () => {
  expect(isPractice({ user: { user_metadata: { google_simulated: true } } })).toBe(true); for (const s of [null, undefined, {}, { user: {} }, { user: { user_metadata: { google_simulated: 'true' } } }]) expect(isPractice(s)).toBe(false);
});
