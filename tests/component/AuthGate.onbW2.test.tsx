// @vitest-environment happy-dom
// Onboarding v2, W2 (sign-up and auth): ONB-R01, R02, R03, R04, R05, R20. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ module: 'coach' as 'coach' | 'parent', session: null as null | { user: { id: string } }, google: false, error: '' }));
const signUp = vi.hoisted(() => vi.fn());
const signIn = vi.hoisted(() => vi.fn());
const logout = vi.hoisted(() => vi.fn(async () => ''));
const reload = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({
  supabase: { rpc: async () => ({ error: null }), auth: { signInWithPassword: signIn, signUp, resend: async () => ({ error: null }), resetPasswordForEmail: async () => ({ error: null }), signOut: async () => ({ error: null }) } },
  authRedirect: () => 'https://example.test/',
}));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => state.google, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/auth/visit', () => ({ readVisit: async () => 'first', markVisited: async () => {} }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: state.module, session: state.session, academy: null, loading: false, academyLoading: false, recovery: false, error: state.error, dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, reload, logout }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'Your session ended. Please sign in again.', LINK_UNUSABLE: 'unusable',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const store = vi.hoisted(() => new Map<string, string>());
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => store.get(k) ?? null, setItem: async (k: string, v: string) => { store.set(k, v); }, removeItem: async (k: string) => { store.delete(k); } } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => fallback }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { LOCATION_LINE, noteSetupFinished } from '../../src/onboarding/location';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const input = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
const type = async (label: string, value: string) => { const el = input(label); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === t || e.getAttribute('aria-label') === t) as HTMLElement;
const field = (label: string) => host.querySelector(`[data-testid="field-${label}"]`) as HTMLElement;
async function mount() { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); await act(async () => { await Promise.resolve(); }); }
async function openSignup() { await mount(); await act(async () => { btn('Create an account').click(); }); }
async function fillValid() { await type('Email address', 'meera@creative.test'); await type('Password', 'abcdef'); await type('Confirm password', 'abcdef'); }
const geo = vi.fn((_ok: (p: unknown) => void, no: () => void) => no());
beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  store.clear(); signUp.mockReset(); signIn.mockReset(); logout.mockClear(); reload.mockClear(); geo.mockClear(); noteSetupFinished(false);
  state.module = 'coach'; state.session = null; state.google = false; state.error = '';
  Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: geo } });
});
afterEach(() => { vi.useRealTimers(); act(() => root.unmount()); host.remove(); });

describe('ONB-R01 clean Create account screen', () => {
  it('one short title, hint under the password field, one primary button, no marketing or checklist', async () => {
    await openSignup();
    const titles = Array.from(host.querySelectorAll('[role=heading]')).map(e => e.textContent ?? '');
    expect(titles).toContain('Create your account'); expect(titles.every(t => t.length <= 28)).toBe(true);
    expect(field('Password').textContent).toContain('At least 6 characters.');
    const hint = Array.from(field('Password').querySelectorAll('*')).find(e => e.children.length === 0 && e.textContent === 'At least 6 characters.')!;
    const inputEl = input('Password'); expect(inputEl.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const banned of ['A calmer teaching day starts here', 'Make yourself at home', 'Create your owner account, then set up your academy', 'Your academy, your way', 'Little strokes']) expect(host.textContent).not.toContain(banned);
    expect(Array.from(host.querySelectorAll('[role=button]')).filter(e => e.textContent === 'Create account')).toHaveLength(1);
    expect(host.querySelector('[role=checkbox], ul, li')).toBeNull();
  });
  it('Google shows only behind the flag', async () => {
    await openSignup(); expect(btn('Continue with Google')).toBeUndefined();
    act(() => root.unmount()); state.google = true; root = createRoot(host); await openSignup(); expect(btn('Continue with Google')).toBeTruthy();
  });
  it('tapping Create account with nothing typed explains in the fields, with no to-do list', async () => {
    await openSignup(); await act(async () => { btn('Create account').click(); });
    expect(host.textContent).toContain('Enter a valid email address.'); expect(host.textContent).not.toContain('To continue,');
    expect(signUp).not.toHaveBeenCalled();
  });
});

describe('ONB-R02 / ONB-S20 password reveal hides itself', () => {
  const show = async () => { await act(async () => { btn('Show password').click(); }); expect(input('Password').type).toBe('text'); };
  it('after 5 s (not at 4.9 s) and the typed value is kept', async () => {
    vi.useFakeTimers(); await openSignup(); await type('Password', 'abcdef'); await show();
    await act(async () => { vi.advanceTimersByTime(4900); }); expect(input('Password').type).toBe('text');
    await act(async () => { vi.advanceTimersByTime(200); }); expect(input('Password').type).toBe('password'); expect(input('Password').value).toBe('abcdef');
  });
  it('when the password field loses focus', async () => {
    await openSignup(); await type('Password', 'abcdef'); await show();
    await act(async () => { input('Password').dispatchEvent(new FocusEvent('focusout', { bubbles: true })); input('Password').dispatchEvent(new FocusEvent('blur')); });
    expect(input('Password').type).toBe('password'); expect(input('Password').value).toBe('abcdef');
  });
  it('tapping the eye to hide does not turn the blur it causes into a second reveal', async () => {
    await openSignup(); await show();
    const eye = btn('Hide password');
    await act(async () => { eye.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); input('Password').dispatchEvent(new FocusEvent('blur')); eye.click(); });
    expect(input('Password').type).toBe('password');
  });
  it('when the page goes to the background', async () => {
    await openSignup(); await show();
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(input('Password').type).toBe('password');
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  });
});

describe('ONB-R04 / ONB-S21 deterministic next screen', () => {
  it('confirmation OFF (a session comes back): no Check-your-email screen, a plain-words notice says why', async () => {
    signUp.mockResolvedValue({ data: { session: { access_token: 't' }, user: { id: 'u', identities: [{}] } }, error: null });
    await openSignup(); await fillValid(); await act(async () => { btn('Create account').click(); }); await act(async () => {});
    expect(host.textContent).not.toContain('Check your email');
    expect(host.textContent).toContain('Your account is ready. Your email did not need confirming, so you can set up your academy now.');
  });
  it('confirmation ON (no session): the locked heading and M07 stay, plus the plain-words line', async () => {
    signUp.mockResolvedValue({ data: { session: null, user: { id: 'u', identities: [{}] } }, error: null });
    await openSignup(); await fillValid(); await act(async () => { btn('Create account').click(); }); await act(async () => {});
    expect(host.textContent).toContain('Check your email');
    expect(host.textContent).toContain('If this email can be registered, a confirmation message will arrive. Open it on this device. Already have an account? Sign in or reset your password.');
    expect(host.textContent).toContain('You see this same screen for every address');
  });
  it('an address used before shows the same screen as a new one, under both settings', async () => {
    const text = async (answer: unknown) => { act(() => root.unmount()); root = createRoot(host); signUp.mockResolvedValue(answer); await openSignup(); await fillValid(); await act(async () => { btn('Create account').click(); }); await act(async () => {}); return host.textContent; };
    const fresh = await text({ data: { session: null, user: { id: 'u', identities: [{}] } }, error: null });
    expect(await text({ data: { session: null, user: { id: 'u2', identities: [] } }, error: null })).toBe(fresh);
    expect(await text({ data: { session: null, user: null }, error: { code: 'user_already_exists', status: 422 } })).toBe(fresh);
  });
});

describe('ONB-R05 / ONB-S22 location from the Create account tap', () => {
  it('the founder line is shown before the tap, on the sign-up screen only once never answered', async () => {
    await openSignup(); expect(host.textContent).toContain(LOCATION_LINE);
  });
  it('tapping Create account asks the browser; denial never blocks sign-up and records no consent', async () => {
    signUp.mockResolvedValue({ data: { session: null, user: { id: 'u', identities: [{}] } }, error: null });
    await openSignup(); await fillValid(); await act(async () => { btn('Create account').click(); }); await act(async () => {});
    expect(geo).toHaveBeenCalledTimes(1); expect(signUp).toHaveBeenCalledTimes(1);
    expect(JSON.parse(store.get('pp.location.v1')!)).toEqual({ state: 'denied' });
  });
  it('an unavailable browser API still signs up', async () => {
    Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: undefined });
    signUp.mockResolvedValue({ data: { session: null, user: { id: 'u', identities: [{}] } }, error: null });
    await openSignup(); await fillValid(); await act(async () => { btn('Create account').click(); }); await act(async () => {});
    expect(signUp).toHaveBeenCalledTimes(1);
  });
  it('allow: only a coarse area and a consent time are stored', async () => {
    Object.defineProperty(globalThis.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { latitude: 12.971599, longitude: 77.594566 } }) } });
    signUp.mockResolvedValue({ data: { session: null, user: { id: 'u', identities: [{}] } }, error: null });
    await openSignup(); await fillValid(); await act(async () => { btn('Create account').click(); }); await act(async () => {});
    const v = JSON.parse(store.get('pp.location.v1')!); expect(v).toMatchObject({ state: 'granted', lat: 12.97, lng: 77.59 }); expect(typeof v.consentAt).toBe('string');
  });
  it('sign-in: the line and the prompt appear only if this device never answered', async () => {
    await mount(); expect(host.textContent).toContain(LOCATION_LINE);
    act(() => root.unmount()); root = createRoot(host); store.set('pp.location.v1', JSON.stringify({ state: 'denied' }));
    await mount(); expect(host.textContent).not.toContain(LOCATION_LINE);
    signIn.mockResolvedValue({ error: null }); await type('Email address', 'meera@creative.test'); await type('Password', 'abcdef');
    await act(async () => { btn('Sign in').click(); }); await act(async () => {}); expect(geo).not.toHaveBeenCalled();
  });
});

describe('ONB-R20 / ONB-S23 reconnect screen never offers Try again for an auth failure', () => {
  it('a rejected session shows Sign in, no Retry, and no "unauthorized" text', async () => {
    state.session = { user: { id: 'u' } }; state.error = 'Your session ended. Please sign in again.';
    await mount(); expect(btn('Retry')).toBeUndefined(); expect(btn('Sign in')).toBeTruthy();
    await act(async () => { btn('Sign in').click(); }); expect(logout).toHaveBeenCalledWith({ keepDrafts: true });
  });
  it('a connection failure still offers Retry', async () => {
    state.session = { user: { id: 'u' } }; state.error = 'We could not reach the server, please try again';
    await mount(); expect(btn('Retry')).toBeTruthy(); expect(btn('Sign in')).toBeUndefined();
  });
});
