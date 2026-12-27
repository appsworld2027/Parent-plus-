// @vitest-environment happy-dom
// Faults from the second round of the whole-journey test (Q280 R2-4), on sign-in and invitations. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ rpc: vi.fn(async (name: string) => ({ data: name === 'issue_parent_link_invite' ? 'f'.repeat(64) : [], error: null })) }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: { auth: {}, rpc: api.rpc }, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/googleAuth', () => ({ isGoogleAuthOn: () => false, isGoogleSimulated: () => false, startGoogleSignIn: async () => ({ ok: true }) }));
vi.mock('../../src/auth/visit', () => ({ readVisit: async () => 'first', markVisited: async () => {} }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ module: 'coach', session: null, academy: { id: 'a1', name: 'Fictional Studio' }, loading: false, academyLoading: false, recovery: false, error: '', dismissError: () => {}, finishRecovery: () => {}, refreshAcademy: () => {}, reload: () => {}, logout: async () => null }),
  safeAuthFailure: (_c: string, m: string) => m, SESSION_ENDED: 'Your session ended.', LINK_UNUSABLE: 'This link could not be used.',
}));
vi.mock('../../src/parent/identity', () => ({ coachRequests: async () => [], identityFailure: () => 'Fictional failure' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/staff/AssistantGate', () => ({ AssistantGate: () => null }));
vi.mock('../../src/ui/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { AuthGate } from '../../src/auth/AuthGate';
import { inviteService } from '../../src/spaces/links';
import { ParentSheet } from '../../src/v6/students/ParentSheet';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const at = (id: string) => document.querySelector(`[data-testid="${id}"]`);
const button = (name: string) => Array.from(document.querySelectorAll('[role=button],[role=checkbox]')).find(e => e.getAttribute('aria-label') === name || e.textContent === name) as HTMLElement | undefined;
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const press = async (name: string) => { expect(button(name), name).toBeTruthy(); await act(async () => { button(name)!.click(); }); await settle(); };
const mount = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider>{node}</FeedbackProvider>); }); await settle(); };
beforeEach(() => {
  process.env.EXPO_PUBLIC_COACH_V6 = 'on'; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); history.pushState(null, '', '/'); });

describe('the address /signup', () => {
  it('opens Create account, not Sign in', async () => {
    history.pushState(null, '', '/signup'); await mount(<AuthGate render={() => null} />);
    expect(at('v6-account')!.textContent).toContain('Confirm password');
  });
});
describe('"Invitation copied" is good news', () => {
  it('is not drawn as a warning', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: async () => {} } });
    await mount(<ParentSheet visible onClose={() => {}} academy="a1" child={{ id: 's1', name: 'Fictional Child' }} onChanged={() => {}} />);
    const input = document.querySelector('input') as HTMLInputElement;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'parent@example.test'); input.dispatchEvent(new Event('input', { bubbles: true })); });
    await act(async () => { (document.querySelector('[role=checkbox]') as HTMLElement).click(); });
    await press('Make the invitation'); await press('Copy the invitation');
    const colourOf = (words: string) => (Array.from(document.querySelectorAll('div')).find(d => d.textContent === words && !d.children.length) as HTMLElement).style.color;
    expect(colourOf('Invitation copied')).toBe(colourOf((Array.from(document.querySelectorAll('div')).find(d => (d.textContent ?? '').startsWith('Ready. Share it') && !d.children.length) as HTMLElement).textContent!));
  });
});
describe('a coach invite that cannot be made says why', () => {
  const create = (message: string) => inviteService.create({ rpc: async () => ({ data: null, error: { message } }) }, { academy: 'a1', classId: null, profile: null, email: '' });
  it('blames the limit only when it is the limit', async () => {
    expect(await create('Too many open invites; revoke some first')).toMatchObject({ ok: false, why: 'limit' });
    for (const message of ['Not available', 'fetch failed']) {
      const r = await create(message);
      expect(r).toMatchObject({ ok: false, why: 'other' }); if (!r.ok) expect(r.reason).not.toContain('20');
    }
  });
});
