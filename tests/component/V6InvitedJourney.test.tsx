// @vitest-environment happy-dom
// Faults found on the invited coach's path by the whole-journey test (Q280: QA-DEF-13342, 13345, 13346, 13349). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ invite: null as string | null }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: { auth: {} }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => false, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/auth/visit', () => ({ readVisit: async () => 'first', markVisited: async () => {} }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => state.invite, forgetCoachInvite: () => {}, rememberInvitedBuild: () => {} }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: null, academy: null, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, reload: () => {}, logout: async () => null }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'Your session ended.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => null }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { AuthGate } from '../../src/auth/AuthGate';
import { AccessEnded } from '../../src/v6/invited/AccessEnded';
import { InvitedFlow } from '../../src/v6/invited/InvitedFlow';
import { BuildScreen } from '../../src/v6/week/BuildScreen';
import { ShellContext } from '../../src/v6/shell/context';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const at = (id: string) => host.querySelector(`[data-testid="${id}"]`);
const button = (name: string) => Array.from(host.querySelectorAll('[role=button]')).find(e => e.getAttribute('aria-label') === name || e.textContent === name) as HTMLElement | undefined;
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const press = async (name: string) => { expect(button(name), name).toBeTruthy(); await act(async () => { button(name)!.click(); }); await settle(); };
const mount = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider>{node}</FeedbackProvider>); }); await settle(); };
beforeEach(() => {
  process.env.EXPO_PUBLIC_COACH_V6 = 'on'; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); state.invite = null;
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe('a signed-out invite link (V6-SCR-01, the invited Welcome)', () => {
  it('says the academy wants them and offers the invitation; Back from the form returns here', async () => {
    state.invite = 'e'.repeat(64); await mount(<AuthGate render={() => null} />);
    expect(at('v6-welcome')).not.toBeNull(); expect(host.textContent).toContain('Your academy'); expect(host.textContent).toContain('wants you.'); expect(button('Get started')).toBeUndefined();
    await press('Open my invitation'); expect(at('v6-account')!.textContent).toContain('Confirm password');
    await press('Back'); expect(at('v6-welcome')).not.toBeNull();
  });
  it('without an invite Welcome is unchanged', async () => {
    await mount(<AuthGate render={() => null} />);
    expect(button('Get started')).toBeTruthy(); expect(button('Open my invitation')).toBeUndefined(); expect(host.textContent).not.toContain('wants you.');
  });
});
describe('the name the owner typed', () => {
  it('is filled in straight after accepting, without a reload', async () => {
    let joined = false;
    const invite = { academy_name: 'Fictional Studio', owner_name: 'Meera', subject: 'drawing' };
    const client = { rpc: async (name: string) => {
      if (name === 'v6_accept_invite') { joined = true; return { data: { step: 'verify' }, error: null }; }
      if (name === 'v6_invite_state') return { data: joined ? { ...invite, status: 'joined', step: 'verify', suggested_name: 'Fictional Kavya' } : { ...invite, status: 'valid' }, error: null };
      return { data: 'profile', error: null };
    } };
    await mount(<InvitedFlow token={'e'.repeat(64)} client={client} store={{ load: async () => ({ owner: '' }), save: async () => true }} onDone={() => {}} onClose={() => {}} />);
    await press('Accept and verify my number'); await press('Looks right');
    expect((host.querySelector('input[aria-label="Name"]') as HTMLInputElement).value).toBe('Fictional Kavya');
  });
});
describe('the academy’s subject on Your profile (QA-DEF-14001)', () => {
  const client = { rpc: async (name: string) => ({ data: name === 'v6_invite_state' ? { status: 'joined', academy_name: 'Fictional Gym', owner_name: 'Meera', subject: 'gymnastics', step: 'profile', suggested_name: 'Fictional Kavya' } : 'profile', error: null }) };
  const on = () => Array.from(host.querySelectorAll('[role=checkbox][aria-checked=true]')).map(e => e.textContent);
  const pick = async (name: string) => { await act(async () => { (Array.from(host.querySelectorAll('[role=checkbox]')).find(e => e.textContent === name) as HTMLElement).click(); }); await settle(); };
  it('is chosen already, can be changed, and is what gets saved', async () => {
    const saved: string[][] = [], store = { load: async () => ({ owner: '', expertise: [] }), save: async (p: { expertise: string[] }) => { saved.push(p.expertise); return true; } };
    await mount(<InvitedFlow token={'e'.repeat(64)} client={client} store={store} onDone={() => {}} onClose={() => {}} />);
    expect(on()).toEqual(['Gymnastics']); await pick('Football'); await pick('Gymnastics'); expect(on()).toEqual(['Football']); await pick('Gymnastics'); await pick('Football');
    await press('Continue'); expect(saved).toEqual([['gymnastics']]);
  });
  it('gives way to what the coach told us before', async () => {
    await mount(<InvitedFlow token={'e'.repeat(64)} client={client} store={{ load: async () => ({ owner: 'Kavya', expertise: ['drawing'] }), save: async () => true }} onDone={() => {}} onClose={() => {}} />);
    expect(on()).toEqual(['Drawing & Art']);
  });
});
describe('Building your space for an invited coach', () => {
  it('ticks only what is true: the classes given, and no page of their own', async () => {
    vi.useFakeTimers();
    try {
      await act(async () => { root.render(<ShellContext.Provider value={{ route: 'build' } as never}><BuildScreen jobs={{ week: async () => ({ classes: 3, sessions: 9, failed: 0, error: null }), plan: async () => true }} onReady={() => {}} onLater={() => {}} /></ShellContext.Provider>); });
      await act(async () => { await vi.advanceTimersByTimeAsync(3200); });
    } finally { vi.useRealTimers(); }
    expect(host.textContent).toContain('3 classes and 9 weekly sessions'); expect(host.textContent).not.toContain('page for parents');
  });
});
describe('a coach the academy has removed', () => {
  const links = (data: unknown, error: unknown = null) => ({ rpc: async () => ({ data, error }) });
  it('is told the access has ended, and can carry on', async () => {
    await mount(<AccessEnded client={links([{ id: 'l1', academy_name: 'Fictional Studio', status: 'ended' }])} fallback={<div data-testid="setup" />} />);
    expect(host.textContent).toContain('Your access to Fictional Studio has ended.'); expect(at('setup')).toBeNull();
    await press('Continue'); expect(at('setup')).not.toBeNull();
  });
  it('NEGATIVE: a new coach, an active link or a failed read go straight on', async () => {
    for (const client of [links([]), links([{ id: 'l1', academy_name: 'X', status: 'ended' }, { id: 'l2', academy_name: 'Y', status: 'active' }]), links(null, { message: 'x' })]) {
      await mount(<AccessEnded key={Math.random()} client={client} fallback={<div data-testid="setup" />} />);
      expect(at('setup')).not.toBeNull(); expect(host.textContent).not.toContain('has ended');
    }
  });
});
