// @vitest-environment happy-dom
// The password pages in the V6 look inside the real AuthGate (V6-XSC-01 to 04, founder 23 Dec 2026): same words and rules as before, the parts of Create account. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ error: '', module: 'coach', recovery: false, busy: false, session: null as null | { user: { id: string; email?: string } } }));
const api = vi.hoisted(() => ({ signUp: vi.fn(), resetPasswordForEmail: vi.fn(), verifyOtp: vi.fn(), updateUser: vi.fn(), signOut: vi.fn(), resend: vi.fn(), signInWithPassword: vi.fn() }));
const gate = vi.hoisted(() => ({ logout: vi.fn(), finishRecovery: vi.fn(), saveNewPassword: vi.fn() }));
vi.mock('../../src/auth/client', () => ({ supabase: { auth: api }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => false, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/auth/visit', () => ({ readVisit: async () => 'first', markVisited: async () => {} }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => null, forgetCoachInvite: () => {} }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: state.module, session: state.session, academy: null, loading: false, academyLoading: state.busy, recovery: state.recovery, error: state.error, dismissError: () => { state.error = ''; }, finishRecovery: gate.finishRecovery, saveNewPassword: gate.saveNewPassword, resetOf: state.recovery ? { id: 'coach-1', email: 'coach@example.test' } : null, refreshAcademy: () => {}, reload: () => {}, logout: gate.logout }),
  safeAuthFailure: (_c: string, m: string) => `${m} Reference: PP-TEST1`, SESSION_ENDED: 'Your session ended. Please sign in again.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => null }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => <div data-testid="old-switcher" /> }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div data-testid="old-page">{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { AuthGate } from '../../src/auth/AuthGate';
import { AUTH_COPY, CHECK_EMAIL_WHY } from '../../src/auth/flows';
import { greeting } from '../../src/auth/signinCopy';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const at = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const btn = (t: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.getAttribute('aria-label') === t || e.textContent === t) as HTMLElement | undefined;
const input = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement | null;
const click = (t: string) => act(async () => { btn(t)!.click(); });
const type = (label: string, value: string) => act(async () => { const el = input(label)!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
const mount = () => act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /><ActionFeedback /></FeedbackProvider>); });
const heading = () => host.querySelector('[role=heading]')?.textContent;
const noOldLook = () => { expect(at('old-page')).toBeNull(); expect(at('old-switcher')).toBeNull(); };
beforeEach(() => {
  process.env.EXPO_PUBLIC_COACH_V6 = 'on';
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  Object.assign(state, { error: '', module: 'coach', recovery: false, session: null, busy: false });
  for (const f of [...Object.values(api), ...Object.values(gate)]) f.mockReset();
  api.resetPasswordForEmail.mockResolvedValue({ error: null }); api.signOut.mockResolvedValue({ error: null }); gate.logout.mockResolvedValue(null);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
const openReset = async () => { await mount(); await click('I already have an account'); await click('Forgot password?'); };
const sendReset = async () => { await openReset(); await type('Email address', 'coach@example.test'); await click('Send recovery email'); };

/** The screen the support mail names. */
const mailScreen = () => /Screen: ([^\n\r]*)/.exec(decodeURIComponent(host.querySelector('[data-testid=support-link]')!.getAttribute('href')!))![1];

describe('Reset password', () => {
  it('has the V6 look and every word it had before', async () => {
    await openReset(); expect(at('v6-recover')).not.toBeNull(); noOldLook();
    const { title, line } = greeting('recover', 'first', false);
    expect(heading()).toBe(title); expect(host.textContent).toContain(line); expect(host.textContent).toContain(AUTH_COPY.SUPPORT);
    expect(btn('Back to sign in')).toBeDefined(); expect(host.querySelector('[data-testid=support-link]')!.textContent).toBe('Contact support'); expect(mailScreen()).toBe('Reset password'); expect(btn('Enter the code from the email')).toBeUndefined();
  });
  it('explains a bad address under the field and sends nothing', async () => {
    await openReset(); await type('Email address', 'coach'); await click('Send recovery email');
    expect(host.textContent).toContain('Enter a valid email address.'); expect(api.resetPasswordForEmail).not.toHaveBeenCalled();
  });
  it('no answer from the service is explained, with the reference behind Details', async () => {
    api.resetPasswordForEmail.mockResolvedValue({ error: {} }); await sendReset();
    expect(host.textContent).toContain(AUTH_COPY.M11); expect(host.textContent).not.toContain('PP-TEST1'); await click('Details'); expect(host.textContent).toContain('Reference: PP-TEST1');
  });
  it('Back and Back to sign in both return to Sign in', async () => {
    for (const name of ['Back', 'Back to sign in']) { await openReset(); await click(name); expect(at('v6-account')).not.toBeNull(); expect(btn('Forgot password?')).toBeDefined(); act(() => root.unmount()); root = createRoot(host); }
  });
});
describe('Enter the code', () => {
  it('opens after the neutral message, and a code is verified for that address', async () => {
    await sendReset(); expect(host.textContent).toContain(AUTH_COPY.M12);
    await click('Enter the code from the email'); expect(at('v6-recover')).not.toBeNull(); noOldLook();
    api.verifyOtp.mockResolvedValue({ error: null }); await type('Recovery code', '123456'); await click('Verify code');
    expect(api.verifyOtp).toHaveBeenCalledWith({ email: 'coach@example.test', token: '123456', type: 'recovery' });
  });
  it('a wrong code keeps what was typed; a new e-mail can still be sent', async () => {
    await sendReset(); await click('Enter the code from the email'); api.verifyOtp.mockResolvedValue({ error: { code: 'otp_expired', status: 403 } });
    await type('Recovery code', '654321'); await click('Verify code');
    expect(host.textContent).toContain(AUTH_COPY.OTP_WRONG); expect(input('Recovery code')!.value).toBe('654321'); expect(btn('Send recovery email')).toBeDefined();
  });
});
describe('New password', () => {
  const open = async () => { state.recovery = true; state.session = { user: { id: 'coach-1', email: 'coach@example.test' } }; await mount(); };
  it('says whose password is changed: the account of the link, as the login service gave it (founder, 25 Dec 2026)', async () => {
    await open(); expect(host.textContent).toContain('This changes the password of coach@example.test only.'); expect(mailScreen()).toBe('New password');
  });
  it('names the account of the link, and keeps what was typed, when somebody else signs in in another tab (QA-DEF-14970)', async () => {
    await open(); await type('New password', 'eight888'); state.session = { user: { id: 'coach-2', email: 'other@example.test' } }; state.busy = true; await mount(); state.busy = false; await mount();
    expect(host.textContent).toContain('This changes the password of coach@example.test only.'); expect(host.textContent).not.toContain('other@example.test'); expect(input('New password')!.value).toBe('eight888');
  });
  it('says whose password was saved when another account is signed in here', async () => {
    gate.saveNewPassword.mockResolvedValue({ othersEnded: true, otherAccount: true }); await open(); await type('New password', 'eight888'); await type('Confirm password', 'eight888'); await click('Save new password');
    expect(document.body.textContent).toContain('The new password of coach@example.test was saved. Another account is signed in here.'); expect(gate.finishRecovery).toHaveBeenCalledTimes(1);
  });
  it('the old password chosen again is said so, under the field, and not as a lost connection (QA-DEF-14976)', async () => {
    gate.saveNewPassword.mockRejectedValue({ status: 422, code: 'same_password' }); await open(); await type('New password', 'eight888'); await type('Confirm password', 'eight888'); await click('Save new password');
    expect(host.textContent).toContain('This is your old password. Choose another one.'); expect(host.textContent).not.toContain(AUTH_COPY.M11); expect(gate.finishRecovery).not.toHaveBeenCalled();
  });
  for (const who of ['the parent app', 'a coach with the V6 switch off'] as const) it(`${who} says whose password is changed (QA-DEF-14977)`, async () => {
    if (who === 'the parent app') state.module = 'parent'; else process.env.EXPO_PUBLIC_COACH_V6 = 'off';
    await open(); expect(at('v6-new-password')).toBeNull(); expect(host.textContent).toContain('This changes the password of coach@example.test only.');
  });
  it('a link whose key ended says to ask for a new one', async () => {
    gate.saveNewPassword.mockRejectedValue({ status: 403, code: 'session_not_found' }); await open(); await type('New password', 'eight888'); await type('Confirm password', 'eight888'); await click('Save new password');
    expect(host.textContent).toContain('This link could not be used.'); expect(gate.finishRecovery).not.toHaveBeenCalled();
  });
  it('has the V6 look and every word it had before', async () => {
    await open(); expect(at('v6-new-password')).not.toBeNull(); noOldLook();
    const { title, line } = greeting('updatePassword', 'first', false);
    expect(heading()).toBe(title); expect(host.textContent).toContain(line); expect(host.textContent).toContain('At least 8 characters.'); expect(btn('Back')).toBeUndefined();
  });
  it('a new password needs at least 8 characters, as at sign-up (V6, 05-DECISIONS section 2), and both entries must match', async () => {
    await open(); await click('Save new password'); expect(host.textContent).toContain('To continue, choose a password of at least 8 characters.');
    await type('New password', 'seven77'); await type('Confirm password', 'seven77'); await click('Save new password'); expect(host.textContent).toContain('Choose a password with at least 8 characters.');
    await type('New password', 'eight888'); await click('Save new password'); expect(host.textContent).toContain('The passwords do not match.'); expect(gate.saveNewPassword).not.toHaveBeenCalled();
  });
  it('saves, ends other sessions and finishes', async () => {
    gate.saveNewPassword.mockResolvedValue({ othersEnded: true, otherAccount: false }); await open(); await type('New password', 'eight888'); await type('Confirm password', 'eight888'); await click('Save new password');
    expect(gate.saveNewPassword).toHaveBeenCalledWith('eight888'); expect(api.updateUser).not.toHaveBeenCalled(); expect(gate.finishRecovery).toHaveBeenCalledTimes(1);
  });
  it('Show reveals both entries, Hide hides them; Cancel signs out and keeps drafts', async () => {
    await open(); await click('Show password'); expect(input('New password')!.type).not.toBe('password'); expect(input('Confirm password')!.type).not.toBe('password');
    await click('Hide password'); expect(input('New password')!.type).toBe('password');
    await click('Cancel'); expect(gate.logout).toHaveBeenCalledWith({ keepDrafts: true });
  });
});
describe('Check your email', () => {
  const open = async () => {
    api.signUp.mockResolvedValue({ data: { session: null, user: null }, error: null }); await mount(); await click('Get started');
    await type('Email', 'coach@example.test'); await type('Password', 'eight888'); await type('Confirm password', 'eight888'); await click('Create account');
  };
  it('has the V6 look and every word it had before, with the 60 second wait', async () => {
    await open(); expect(at('v6-check-email')).not.toBeNull(); noOldLook(); expect(heading()).toBe('Check your email');
    expect(host.textContent).toContain(AUTH_COPY.M7); expect(host.textContent).toContain(CHECK_EMAIL_WHY);
    const again = Array.from(host.querySelectorAll('[role=button]')).find(e => /^Resend confirmation email in \d+ s$/.test(e.textContent ?? ''))!; expect(again.getAttribute('aria-disabled')).toBe('true');
  });
  it('Back to sign in opens Sign in', async () => { await open(); await click('Back to sign in'); expect(at('v6-account')).not.toBeNull(); expect(btn('Forgot password?')).toBeDefined(); });
});
describe('Who keeps the earlier look', () => {
  it('Parent Plus', async () => { state.module = 'parent'; await mount(); await click('Forgot password?'); expect(at('v6-recover')).toBeNull(); expect(at('old-page')).not.toBeNull(); });
  it('a coach with the V6 switch off', async () => { process.env.EXPO_PUBLIC_COACH_V6 = 'off'; await mount(); await click('Forgot password?'); expect(at('v6-recover')).toBeNull(); expect(at('old-page')).not.toBeNull(); });
});
