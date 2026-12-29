// @vitest-environment happy-dom
// A coach the academy removes (QA-DEF-13349, second review of #776). Fictional data only.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ links: [] as { academy_name: string; id: string; status: string }[], assistant: false, academy: null as null | { id: string; role: string; name?: string }, reload: vi.fn(), rpcError: false, role: 'coach' as string | null, asked: 0, wait: null as Promise<void> | null }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: { auth: {}, rpc: async (name: string) => name === 'staff_role' && (state.asked++, !state.rpcError) ? await (async () => { const role = state.role; await state.wait; return { data: role, error: null }; })() : state.rpcError ? { data: null, error: { message: 'offline' } } : { data: state.links, error: null } }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => false, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/spaces/inviteCapture', () => ({ peekCoachInvite: () => null, forgetCoachInvite: () => {}, rememberInvitedBuild: () => {} }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: { user: { id: 'u1' } }, academy: state.academy, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, reload: state.reload, logout: async () => null }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'Your session ended.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: ({ fallback }: { fallback: React.ReactNode }) => state.assistant ? <div data-testid="assistant" /> : <>{fallback}</> }));
vi.mock('../../src/onboarding/SetupWizard', () => ({ SetupWizard: () => <div data-testid="setup" /> }));
vi.mock('../../src/onboarding/HomeGateMount', () => ({ HomeGateMount: ({ render }: { render: () => React.ReactNode }) => <>{render()}</>, liveGateDeps: () => ({}) }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { AuthGate } from '../../src/auth/AuthGate';
import { INSIDE, SET_UP } from '../../src/start/parts';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ErrorCard } from '../../src/ui/v6/states';
import { Toast } from '../../src/ui/v6/Toast';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ended = { id: 'l1', academy_name: 'Sunrise Arts Academy', status: 'ended' };
let host: HTMLDivElement, root: ReturnType<typeof createRoot>;
const at = (id: string) => host.querySelector(`[data-testid="${id}"]`);
const draw = async (app: React.ReactNode = <div data-testid="app" />) => { await act(async () => { root.render(<FeedbackProvider><AuthGate render={() => app} /></FeedbackProvider>); }); for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
beforeAll(async () => { await Promise.all([INSIDE.load(), SET_UP.load()]); }, 60_000); // fetched ahead, as it is while a person signs in (QA-DEF-1101); a slower machine needs more than the turns below
beforeEach(() => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; host = document.body.appendChild(document.createElement('div')); root = createRoot(host); Object.assign(state, { links: [], assistant: false, academy: null, rpcError: false, role: 'coach', asked: 0, wait: null }); state.reload.mockClear(); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('after removal', () => {
  it('a former coach who is now an assistant goes to their work, not to the access-ended page each time', async () => {
    state.links = [ended]; state.assistant = true; await draw();
    expect(at('assistant')).not.toBeNull(); expect(at('v6-access-ended')).toBeNull();
  });
  it('a former coach with nothing else is told their access ended', async () => {
    state.links = [ended]; await draw(); expect(at('v6-access-ended')).not.toBeNull();
  });
  // The word is the server's role in the open academy (staff_role), so a coach who also teaches elsewhere is covered (review P267 on #798).
  it('removed while the app is open: a failed screen asks the role there once and reloads', async () => {
    state.academy = { id: 'a1', role: 'coach' }; state.role = null; state.links = [ended, { ...ended, id: 'l2', status: 'active' }];
    await draw(<ErrorCard onRetry={() => {}} />);
    expect(state.reload).toHaveBeenCalledTimes(1);
    await draw(<ErrorCard key="again" onRetry={() => {}} />); expect(state.reload).toHaveBeenCalledTimes(1);
  });
  it('a screen that stays on its error asks once, however often the app redraws', async () => {
    state.academy = { id: 'a2', role: 'coach' };
    const card = <ErrorCard onRetry={() => {}} />;
    const reload = state.reload;
    await draw(card); state.reload = vi.fn(); await draw(card); state.reload = reload;
    expect(state.asked).toBe(1);
  });
  it('an answer that arrives after the coach signed out or the screens went is ignored', async () => {
    state.academy = { id: 'a4', role: 'coach' }; state.role = null;
    let open!: () => void; state.wait = new Promise<void>(r => { open = r; });
    await draw(<ErrorCard onRetry={() => {}} />); state.academy = { id: 'a5', role: 'coach' }; await draw(<div />);
    open(); state.wait = null; await draw(<div />);
    expect(state.reload).not.toHaveBeenCalled();
  });
  it('moved to another academy, they are told whose access ended', async () => {
    state.academy = { id: 'a6', role: 'coach', name: 'Sunrise Arts Academy' }; state.role = null;
    await draw(<ErrorCard onRetry={() => {}} />);
    state.academy = { id: 'own', role: 'owner', name: 'My Studio' }; await draw(<Toast />); // the shell draws the notices
    expect(document.body.textContent).toContain('Your access to Sunrise Arts Academy has ended.');
  });
  it('a second removal from the same academy, later, is noticed too', async () => {
    state.academy = { id: 'a7', role: 'coach' }; state.role = null; const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    await draw(<ErrorCard onRetry={() => {}} />); expect(state.reload).toHaveBeenCalledTimes(1);
    clock.mockReturnValue(1_000_000 + 120_000); await draw(<ErrorCard key="later" onRetry={() => {}} />);
    expect(state.reload).toHaveBeenCalledTimes(2); clock.mockRestore();
  });
  it('NEGATIVE: still a coach, or the check cannot be made: nothing is reloaded', async () => {
    state.academy = { id: 'a3', role: 'coach' }; await draw(<ErrorCard onRetry={() => {}} />);
    state.role = null; state.rpcError = true; await draw(<ErrorCard key="b" onRetry={() => {}} />);
    expect(state.reload).not.toHaveBeenCalled();
  });
});
