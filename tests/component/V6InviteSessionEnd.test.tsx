// @vitest-environment happy-dom
// Second review of #776: when the session ends, the invitation goes from the gate's memory too, not only from the device. Fictional data only.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi, beforeAll } from 'vitest';
const state = vi.hoisted(() => ({ invite: 'f'.repeat(64) as string | null, session: null as null | { user: { id: string } } }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: { auth: {} }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => false, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => state.invite, forgetCoachInvite: () => {}, rememberInvitedBuild: () => {} }));
vi.mock('../../src/spaces/CoachInviteScreen', () => ({ CoachInviteScreen: () => <div data-testid="invite-screen" /> }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: state.session, academy: null, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, reload: () => {}, logout: async () => null }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'Your session ended.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => null }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { AuthGate } from '../../src/auth/AuthGate';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { INSIDE, SET_UP } from '../../src/start/parts';
beforeAll(async () => { await Promise.all([INSIDE.load(), SET_UP.load()]); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101)
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('the invited coach\'s session ends (signed out by the service, or by them)', () => {
  it('the next person on the phone meets the ordinary Welcome', async () => {
    process.env.EXPO_PUBLIC_COACH_V6 = 'on'; vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    const host = document.body.appendChild(document.createElement('div')), root = createRoot(host);
    const draw = async () => { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => null} /></FeedbackProvider>); }); for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
    await draw(); expect(host.textContent).toContain('Open my invitation');
    state.session = { user: { id: 'u1' } }; await draw(); expect(host.querySelector('[data-testid="invite-screen"]')).not.toBeNull();
    state.session = null; state.invite = null; await draw(); // the sign-out listener has cleared the device
    expect(host.textContent).not.toContain('Open my invitation'); expect(host.querySelector('[data-testid="v6-welcome"]')).not.toBeNull();
    act(() => root.unmount()); vi.unstubAllGlobals();
  });
});
