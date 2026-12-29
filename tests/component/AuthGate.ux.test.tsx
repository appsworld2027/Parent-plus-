// @vitest-environment happy-dom
// FB16 UX lane (founder review of the preview @cfd8cd0, 16-17 Dec 2026): compact sign-in, inline errors, eye icon, 5 s auto-hide,
// greeting from device state, Create account help, no dev copy, no Sign out on setup. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ module: 'coach' as 'coach' | 'parent', session: null as null | { user: { id: string } }, google: false, visited: false }));
const signIn = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({
  supabase: { rpc: async () => ({ error: null }), from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }), auth: { signInWithPassword: signIn, signUp: async () => ({ error: null }), resend: async () => ({ error: null }), resetPasswordForEmail: async () => ({ error: null }), signOut: async () => ({ error: null }) } },
  authRedirect: () => 'https://example.test/',
}));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => state.google, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/auth/visit', () => ({ readVisit: async () => (state.visited ? 'returning' : 'first'), markVisited: async () => {} }));
const logout = vi.hoisted(() => vi.fn(async () => ''));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: state.module, session: state.session, academy: null, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, reload: () => {}, logout }),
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
const type = async (label: string, value: string) => { const el = input(label); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t || e.getAttribute('aria-label') === t) as HTMLElement;
const field = (label: string) => host.querySelector(`[data-testid="field-${label}"]`) as HTMLElement;
const alertIn = (label: string) => field(label).querySelector('[data-testid="field-error"]')?.textContent ?? null;
const alerts = () => Array.from(host.querySelectorAll('[role=alert]')).map(e => e.textContent);
async function mount() { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); await act(async () => { await Promise.resolve(); }); }
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); signIn.mockReset(); logout.mockClear(); state.module = 'coach'; state.session = null; state.google = false; state.visited = false; });
afterEach(() => { vi.useRealTimers(); act(() => root.unmount()); host.remove(); });

describe('sign-in screen (founder review)', () => {
  it('greets a first-time device with Welcome and a one-line benefit; never "welcome back"', async () => {
    await mount();
    expect(host.textContent).toContain('Welcome to Coach Plus'); expect(host.textContent).not.toMatch(/welcome back/i);
    expect(host.textContent).toContain('Your Coaching Partner and Ecosystem');
  });
  it('greets a returning device with Welcome back', async () => { state.visited = true; await mount(); expect(host.textContent).toContain('Welcome back.'); expect(host.textContent).not.toContain('Welcome to Coach Plus'); });
  it('has none of the vague taglines, workspace wording or dev copy', async () => {
    await mount();
    for (const mode of ['login', 'signup']) {
      if (mode === 'signup') await act(async () => { btn('Create an account').click(); });
      expect(host.textContent).not.toMatch(/more connected|make yourself at home|calmer teaching|workspace|development preview|v0\.\d+|interface preview|then set up your academy/i);
    }
  });
  it('shows the app name big with a logo and no kicker', async () => { await mount(); expect(host.textContent).toContain('Coach Plus'); expect(host.textContent).not.toMatch(/YOUR COACH WORKSPACE/); });
  it('puts Sign in and Create an account side by side; Forgot password? is small and directly under the password field', async () => {
    await mount();
    const row = btn('Sign in').parentElement!; expect(row.contains(btn('Create an account'))).toBe(true);
    expect(field('Password').contains(btn('Forgot password?'))).toBe(true); expect(field('Email address').contains(btn('Forgot password?'))).toBe(false);
  });
  it('the eye icon sits inside the password field, toggles it, and hides the password again after 5 seconds', async () => {
    vi.useFakeTimers(); await mount();
    expect(host.querySelectorAll('[aria-label="Show password"]').length).toBe(1); expect(btn('Show password').textContent).toBe('');
    expect(input('Password').type).toBe('password');
    await act(async () => { btn('Show password').click(); }); expect(input('Password').type).toBe('text'); expect(btn('Hide password')).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(4900); }); expect(input('Password').type).toBe('text');
    await act(async () => { vi.advanceTimersByTime(200); }); expect(input('Password').type).toBe('password');
  });
  it('typing while the password is shown does not extend the 5 second window', async () => {
    vi.useFakeTimers(); await mount(); await act(async () => { btn('Show password').click(); });
    await act(async () => { vi.advanceTimersByTime(3000); }); await type('Password', 'abcd');
    await act(async () => { vi.advanceTimersByTime(2100); }); expect(input('Password').type).toBe('password');
  });
  it('shows Continue with Google first when it is on, and nothing when it is off', async () => {
    await mount(); expect(btn('Continue with Google')).toBeUndefined();
    state.google = true; await act(async () => { root.unmount(); }); root = createRoot(host); await mount();
    expect(btn('Continue with Google')).toBeTruthy();
    expect(host.textContent!.indexOf('Continue with Google')).toBeLessThan(host.textContent!.indexOf('Email address'));
  });
  it('the Explore interface preview button is gone for real users', async () => { await mount(); expect(btn('Explore interface preview')).toBeUndefined(); });
});

describe('inline errors', () => {
  it('a bad email shows red-on-yellow under the email field only', async () => {
    await mount(); await type('Email address', 'nope'); await type('Password', 'abcdef');
    await act(async () => { btn('Sign in').click(); });
    expect(alerts()).toEqual(['Enter a valid email address.']);
    expect(alertIn('Email address')).toBe('Enter a valid email address.'); expect(alertIn('Password')).toBeNull();
    expect(signIn).not.toHaveBeenCalled();
  });
  it('a wrong password is shown under the password field, not in a separate block', async () => {
    signIn.mockResolvedValue({ error: { code: 'invalid_credentials' } });
    await mount(); await type('Email address', 'meera@creative.test'); await type('Password', 'abcdef');
    await act(async () => { btn('Sign in').click(); });
    expect(alertIn('Password')).toContain('Wrong email or password'); expect(alertIn('Email address')).toBeNull();
  });
  it('sign-up: the password rule hint sits under the password field and the mismatch error under confirm password', async () => {
    await mount(); await act(async () => { btn('Create an account').click(); });
    expect(field('Password').textContent).toContain('At least 6 characters.');
    await type('Email address', 'meera@creative.test'); await type('Password', 'abcdef'); await type('Confirm password', 'abcdeg');
    await act(async () => { btn('Create account').click(); });
    expect(alertIn('Confirm password')).toBe('The passwords do not match.'); expect(alertIn('Password')).toBeNull(); expect(alertIn('Email address')).toBeNull();
    expect(alerts()).toHaveLength(1);
  });
  it('Create account looks not ready until valid; tapping it shows each problem under its field (no to-do list, ONB-R01) and sends nothing', async () => {
    await mount(); await act(async () => { btn('Create an account').click(); });
    const create = btn('Create account'); expect(create.getAttribute('aria-disabled')).not.toBe('true');
    await act(async () => { create.click(); });
    expect(host.textContent).not.toContain('To continue,');
    expect(alerts()).toContain('Enter a valid email address.');
  });
  it('editing a field clears its own error', async () => {
    await mount(); await type('Email address', 'nope'); await type('Password', 'abcdef'); await act(async () => { btn('Sign in').click(); });
    expect(alerts()).toHaveLength(1); await type('Email address', 'meera@creative.test'); expect(alerts()).toHaveLength(0);
  });
});

describe('setup screen', () => {
  it('has no Sign out button, no kicker, no workspace wording; Back returns to sign-in by signing out', async () => {
    state.session = { user: { id: 'u1' } }; await mount();
    expect(btn('Sign out')).toBeUndefined(); expect(host.textContent).not.toMatch(/MAKE YOURSELF AT HOME|set up your workspace/i);
    await act(async () => { btn('Back to sign in').click(); }); expect(logout).toHaveBeenCalledTimes(1);
  });
});

describe('stale errors', () => {
  it('Resend confirmation clears the earlier error under Email (found by locked spec SI-10)', async () => {
    signIn.mockResolvedValue({ error: { code: 'email_not_confirmed' } });
    await mount(); await type('Email address', 'meera@creative.test'); await type('Password', 'abcdef');
    await act(async () => { btn('Sign in').click(); });
    expect(alerts()).toHaveLength(1); expect(alertIn('Email address')).toContain('Open your confirmation email'); expect(alertIn('Password')).toBeNull();
    await act(async () => { btn('Resend confirmation email').click(); });
    expect(alerts()).toHaveLength(0);
  });
});

// ONB W1 (R03, R16, R17, R19): shared FieldError linked to its field, one header, no duplicate Back, Support mailto, no dev copy.
describe('ONB W1 foundations on the sign-in screen', () => {
  it('R03: the email input points at its error with aria-describedby and is marked invalid; the error text has that id', async () => {
    await mount(); await type('Email address', 'nope'); await type('Password', 'abcdef');
    await act(async () => { btn('Sign in').click(); });
    const el = input('Email address'); const id = el.getAttribute('aria-describedby');
    expect(id).toBeTruthy(); expect(el.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector(`[id="${id}"]`)?.textContent).toBe('Enter a valid email address.');
    expect(input('Password').getAttribute('aria-describedby')).toBeNull();
  });
  it('R16: shows the Coach Plus header with the tagline on sign-in, and Back appears nowhere on sign-in', async () => {
    await mount();
    expect(host.querySelector('[data-testid="shell-header"]')).not.toBeNull();
    expect(host.textContent).toContain('Coach Plus'); expect(host.textContent).toContain('Your Coaching Partner and Ecosystem');
    expect(host.querySelector('[aria-label="Back"]')).toBeNull();
  });
  it('R16: on Create account there is "Back to sign in" and no second Back arrow', async () => {
    await mount(); await act(async () => { btn('Create an account').click(); });
    expect(host.querySelector('[aria-label="Back"]')).toBeNull(); expect(btn('Back to sign in')).toBeTruthy();
  });
  it('R19: the Support link opens a mailto to the support address with version, platform and screen, and no personal data', async () => {
    await mount(); await type('Email address', 'me@example.test'); await type('Password', 'secret123');
    const a = host.querySelector('[data-testid="support-link"]') as HTMLAnchorElement; expect(a).not.toBeNull();
    const href = a.getAttribute('href') ?? ''; expect(href.startsWith('mailto:Spngmm@gmail.com?')).toBe(true);
    const body = new URLSearchParams(href.split('?')[1]).get('body') ?? '';
    expect(body).toContain('Screen: Sign in'); expect(body).toMatch(/App version: /); expect(body).toMatch(/Platform: /);
    expect(decodeURIComponent(href)).not.toMatch(/secret123|me@example\.test/);
  });
});
