// @vitest-environment happy-dom
// The invitation inside the real sign-in gate (V6 draws it full screen), the pop-up on the V6 account screen, and the two follow-ups
// of review P267 on the invited profile. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi, beforeAll } from 'vitest';
const state = vi.hoisted(() => ({ session: null as null | { user: { id: string } }, invite: null as string | null }));
const api = vi.hoisted(() => ({ signInWithPassword: vi.fn(async () => ({ data: {}, error: null })), signUp: vi.fn(async () => ({ data: { session: {}, user: { id: 'u1' } }, error: null })) }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: { auth: api }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => false, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/auth/visit', () => ({ readVisit: async () => 'first', markVisited: async () => {} }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => state.invite, forgetCoachInvite: () => {}, rememberInvitedBuild: () => {} }));
vi.mock('../../src/spaces/CoachInviteScreen', () => ({ CoachInviteScreen: () => <div data-testid="invite-screen" /> }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: state.session, academy: null, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, reload: () => {}, logout: async () => null }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'Your session ended.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => null }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => <div data-testid="switcher" /> }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { AccountForm } from '../../src/auth/AccountForm';
import { AuthGate } from '../../src/auth/AuthGate';
import { InvitedFlow } from '../../src/v6/invited/InvitedFlow';
import { FeedbackProvider, useFeedback } from '../../src/ui/ActionFeedback';
import { INSIDE, SET_UP } from '../../src/start/parts';
beforeAll(async () => { await Promise.all([INSIDE.load(), SET_UP.load()]); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101)
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const at = (id: string) => host.querySelector(`[data-testid="${id}"]`);
const button = (name: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.getAttribute('aria-label') === name || e.textContent === name) as HTMLElement | undefined;
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const mount = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider>{node}</FeedbackProvider>); }); await settle(); };
beforeEach(() => {
  process.env.EXPO_PUBLIC_COACH_V6 = 'on'; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  state.session = null; state.invite = null;
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe('the invitation fills the screen', () => {
  it('has no earlier sign-in frame around it', async () => {
    state.session = { user: { id: 'u1' } }; state.invite = 'e'.repeat(64);
    await mount(<AuthGate render={() => null} />);
    expect(at('invite-screen')).not.toBeNull(); expect(at('switcher')).toBeNull(); expect(at('support-link')).toBeNull();
  });
});
describe('messages reach the V6 account screen', () => {
  function Say() { const { show } = useFeedback(); return <button onClick={() => show({ kind: 'success', title: '', message: 'Fictional message', source: 't' })}>say</button>; }
  it('shows a confirmation as the V6 pop-up', async () => {
    state.invite = 'e'.repeat(64);
    await mount(<><Say /><AuthGate render={() => null} /></>);
    await act(async () => { button('Open my invitation')!.click(); }); await settle();
    expect(at('v6-account')).not.toBeNull();
    await act(async () => { (Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'say') as HTMLElement).click(); }); await settle();
    expect(at('v6-toast')?.textContent).toBe('Fictional message');
  });
  it('NEGATIVE: a message already written on the form is not repeated in a pop-up', async () => {
    const form = { mode: 'login' as const, email: '', password: '', confirm: '', errors: {}, failure: '', message: 'Fictional message', busy: false, google: false, reveal: false };
    const nothing = () => {};
    await mount(<><Say /><AccountForm {...form} onEmail={nothing} onPassword={nothing} onConfirm={nothing} onReveal={nothing} onRevealPressIn={nothing} onFieldBlur={nothing} onSubmit={nothing} onGoogle={nothing} onSwitch={nothing} onForgot={nothing} onParent={nothing} /></>);
    await act(async () => { host.querySelector('button')!.click(); }); await settle();
    expect(at('v6-toast')).toBeNull(); expect(host.textContent!.split('Fictional message')).toHaveLength(2);
  });
});
describe('no sign-in pop-up over the invitation (review P267 on #749)', () => {
  let seen: string[] = [];
  function Watch() { const { notice } = useFeedback(); if (notice) seen.push(notice.message); return null; }
  const type = async (label: string, value: string) => act(async () => { const el = host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
  const press = async (name: string) => { await act(async () => { button(name)!.click(); }); await settle(); };
  /** Signs in from the V6 form; returns every message announced. */
  async function signIn(invite: string | null) {
    seen = []; state.invite = invite;
    await mount(<><Watch /><AuthGate render={() => null} /></>);
    if (!at('v6-account')) await press('I already have an account');
    if (at('v6-account')!.textContent!.includes('Confirm password')) await press('Sign in');
    await type('Email', 'coach@example.test'); await type('Password', 'fictional-password'); await press('Sign in');
    expect(api.signInWithPassword).toHaveBeenCalled();
    return seen;
  }
  beforeEach(() => api.signInWithPassword.mockClear());
  it('with an invite waiting, signing in announces nothing', async () => { expect(await signIn('e'.repeat(64))).toEqual([]); });
  // Q280 R2-4: V6 shows no such message at all.
  it('without one, V6 announces nothing either', async () => { expect(await signIn(null)).toEqual([]); });
  it('an invited coach signed in straight away on sign-up is told nothing and never to check their e-mail', async () => {
    seen = []; state.invite = 'e'.repeat(64);
    await mount(<><Watch /><AuthGate render={() => null} /></>);
    if (!at('v6-account')) await press('I already have an account');
    if (!at('v6-account')!.textContent!.includes('Confirm password')) await press('Create account');
    await type('Email', 'coach@example.test'); await type('Password', 'fictional-password'); await type('Confirm password', 'fictional-password'); await press('Create account');
    expect(api.signUp).toHaveBeenCalled(); expect(seen).toEqual([]); expect(at('v6-check-email')).toBeNull();
    expect(host.textContent).not.toContain('Check your email');
  });
});

describe('the earlier "Other" subject (review P267 on #749)', () => {
  const client = { rpc: async () => ({ data: { status: 'joined', step: 'profile', academy_name: 'Fictional Studio', owner_name: 'Meera', subject: 'drawing' }, error: null }) };
  it('choosing a third subject says it will be replaced; a second one does not', async () => {
    const store = { load: async () => ({ owner: 'Fictional Asha', expertise: ['drawing'], hiddenOther: true }), save: async () => true };
    await mount(<InvitedFlow token={'e'.repeat(64)} client={client} store={store} onDone={() => {}} onClose={() => {}} />);
    const pick = async (name: string) => { await act(async () => { (host.querySelector(`[role=checkbox][aria-label="${name}"]`) as HTMLElement).click(); }); await settle(); };
    await pick('Football'); expect(host.textContent).not.toContain('will be replaced');
    await pick('Gymnastics'); expect(host.textContent).toContain('Your earlier “Other” subject will be replaced.');
  });
});

describe('a saved profile that cannot be read is never shown as empty', () => {
  const client = { rpc: async () => ({ data: { status: 'joined', step: 'profile', academy_name: 'Fictional Studio', owner_name: 'Meera', subject: 'drawing' }, error: null }) };
  it('offers to try again, and shows the form with what was saved once it can be read', async () => {
    let broken = true;
    const store = { load: async () => { if (broken) throw new Error('timeout'); return { owner: 'Fictional Asha' }; }, save: async () => true };
    await mount(<InvitedFlow token={'e'.repeat(64)} client={client} store={store} onDone={() => {}} onClose={() => {}} />);
    expect(at('v6-profile')).toBeNull(); expect(host.textContent).toContain('Something went wrong');
    broken = false; await act(async () => { button('Try again')!.click(); }); await settle();
    expect((host.querySelector('input[aria-label="Name"]') as HTMLInputElement).value).toBe('Fictional Asha');
  });
});
