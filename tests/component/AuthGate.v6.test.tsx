// @vitest-environment happy-dom
// The V6 sign-in and sign-up form inside the real AuthGate: Back, error help, password length, reduced motion and safe area
// (independent review of #726, findings 1, 2, 3, 9 and 10). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ error: '', invite: null as string | null, paint: () => {} }));
const signIn = vi.hoisted(() => vi.fn());
const signUp = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({ supabase: { auth: { signInWithPassword: signIn, signUp } }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => false, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/auth/visit', () => ({ readVisit: async () => 'first', markVisited: async () => {} }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => state.invite, forgetCoachInvite: () => {} }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: null, academy: null, loading: false, academyLoading: false, recovery: false, error: state.error, dismissError: () => { state.error = ''; state.paint(); }, finishRecovery: () => {}, refreshAcademy: () => {}, reload: () => {}, logout: async () => null }),
  safeAuthFailure: (_c: string, m: string) => m === 'Wrong email or password' ? m : `${m} Reference: PP-TEST1`, SESSION_ENDED: 'Your session ended. Please sign in again.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => null }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root, top = 0;
const motion = { on: false, listeners: new Set<(e: { matches: boolean }) => void>() };
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.getAttribute('aria-label') === t || e.textContent === t) as HTMLElement | undefined;
const click = (t: string) => act(async () => { btn(t)!.click(); });
const type = (label: string, value: string) => act(async () => { const el = host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
const at = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
async function mount() {
  const paint = () => root.render(<SafeAreaInsetsContext.Provider value={{ top, bottom: 0, left: 0, right: 0 }}><FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider></SafeAreaInsetsContext.Provider>);
  state.paint = paint; await act(async () => { paint(); });
}
beforeEach(() => {
  process.env.EXPO_PUBLIC_COACH_V6 = 'on';
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  state.error = ''; state.invite = null; top = 0; signIn.mockReset(); signUp.mockReset(); motion.on = false; motion.listeners.clear();
  vi.stubGlobal('matchMedia', () => ({ get matches() { return motion.on; }, addEventListener: (_: string, f: never) => motion.listeners.add(f), removeEventListener: (_: string, f: never) => motion.listeners.delete(f) }));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe('Back (finding 1)', () => {
  it('returns to Welcome after a bad e-mail link', async () => {
    state.error = 'We could not sign you in from this link. Reference: PP-TEST1'; await mount();
    expect(at('v6-account')).not.toBeNull();
    await click('Back'); expect(at('v6-welcome')).not.toBeNull(); expect(state.error).toBe('');
  });
  // V6-SCR-01: an invite link opens the invited Welcome ("Open my invitation"), so Back has somewhere true to return to (QA-DEF-13342).
  it('returns to the invited Welcome while an invite waits', async () => {
    state.invite = 'fictional-invite'; await mount();
    expect(at('v6-welcome')).not.toBeNull(); await click('Open my invitation'); expect(btn('Sign up as a Parent')).toBeDefined();
    await click('Back'); expect(at('v6-welcome')).not.toBeNull();
  });
});
describe('Parent on Create account (QA-DEF-13333)', () => {
  it('answers with V6’s line and stays on the page', async () => {
    const leave = vi.fn(); vi.stubGlobal('location', { ...globalThis.location, pathname: '/', search: '', assign: leave });
    await mount(); await click('Get started'); await click('Sign up as a Parent');
    expect(at('v6-toast')!.textContent).toBe('Parent sign-up is a separate app'); expect(at('v6-account')).not.toBeNull(); expect(leave).not.toHaveBeenCalled();
  });
});
describe('Help with an error (finding 2)', () => {
  it('keeps the reference behind Details and offers Contact support', async () => {
    await mount(); await click('I already have an account'); expect(host.querySelector('[data-testid=support-link]')).toBeNull();
    signIn.mockResolvedValue({ error: { code: 'unexpected_failure', status: 500 } });
    await type('Email', 'coach@example.test'); await type('Password', 'fictional-pass'); await click('Sign in');
    expect(host.textContent).toContain('We could not reach the server, please try again'); expect(host.textContent).not.toContain('PP-TEST1');
    expect(host.querySelector('[data-testid=support-link]')!.textContent).toBe('Contact support');
    expect(decodeURIComponent(host.querySelector('[data-testid=support-link]')!.getAttribute('href')!)).toMatch(/Screen: Sign in$/);
    expect(btn('Details')!.getAttribute('aria-expanded')).toBe('false');
    await click('Details'); expect(btn('Details')!.getAttribute('aria-expanded')).toBe('true'); expect(host.textContent).toContain('Reference: PP-TEST1');
  });
  it('a message under a field folds its reference away too', async () => {
    await mount(); await click('I already have an account');
    signIn.mockResolvedValue({ error: { code: 'email_not_confirmed', status: 400 } });
    await type('Email', 'coach@example.test'); await type('Password', 'fictional-pass'); await click('Sign in');
    expect(host.textContent).toContain('Open your confirmation email before signing in.'); expect(host.textContent).not.toContain('PP-TEST1');
    await click('Details'); expect(host.textContent).toContain('Reference: PP-TEST1'); expect(btn('Resend confirmation email')).toBeDefined();
  });
  it('a wrong password shows one plain line with no Details', async () => {
    await mount(); await click('I already have an account'); signIn.mockResolvedValue({ error: { code: 'invalid_credentials', status: 400 } });
    await type('Email', 'coach@example.test'); await type('Password', 'fictional-pass'); await click('Sign in');
    expect(host.textContent).toContain('Wrong email or password'); expect(btn('Details')).toBeUndefined();
  });
  it('an unusable link offers a new one', async () => {
    state.error = 'This link could not be used. Reference: PP-TEST1'; await mount(); expect(host.textContent).not.toContain('PP-TEST1');
    await click('Request a new link'); expect(btn('Send recovery email')).toBeDefined(); expect(state.error).toBe('');
  });
});
describe('Password length at sign-up (finding 3)', () => {
  it.each(['five5', 'seven77'])('%s is told at least 8', async value => {
    await mount(); await click('Get started'); await type('Email', 'coach@example.test'); await type('Password', value); await type('Confirm password', value); await click('Create account');
    expect(host.textContent).toContain('Choose a password with at least 8 characters.'); expect(host.textContent).not.toContain('at least 6'); expect(signUp).not.toHaveBeenCalled();
  });
  it('an older 6-character password still signs in', async () => {
    await mount(); await click('I already have an account'); signIn.mockResolvedValue({ error: null });
    await type('Email', 'coach@example.test'); await type('Password', 'older6'); await click('Sign in'); expect(signIn).toHaveBeenCalledTimes(1);
  });
});
describe('Welcome (findings 9 and 10)', () => {
  it('stops moving when reduced motion is switched on while it is open', async () => {
    await mount(); expect(at('v6-slide-1')).not.toBeNull();
    motion.on = true; await act(async () => { motion.listeners.forEach(f => f({ matches: true })); });
    expect(at('v6-slide-1')).toBeNull(); expect(at('v6-slide-0')!.getAttribute('aria-hidden')).not.toBe('true');
    await act(async () => { root.render(null); }); expect(motion.listeners.size).toBe(0);
  });
  it.each([[0, 28.8], [20, 28.8], [59, 59]])('a safe area of %s leaves %s clear at the top of both screens', async (inset, clear) => {
    top = inset; await mount();
    const padded = (id: string) => Array.from(at(id)!.querySelectorAll<HTMLElement>('*')).map(e => parseFloat(getComputedStyle(e).paddingTop)).filter(n => n > 20);
    expect(padded('v6-welcome')).toContain(clear + 20);
    await click('Get started'); expect(padded('v6-account')).toContain(clear + 8);
  });
});
