// @vitest-environment happy-dom
// FB16 UX onboarding (QA on #628): the coarse location kept for set-up is forgotten on every sign-out. Fictional ids only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const sb_rpc = vi.hoisted(() => ({ calls: [] as string[], answer: (_n: string): Promise<unknown> | unknown => ({ data: null, error: null }) }));
const sb = vi.hoisted(() => {
  const state = { listener: null as null | ((e: string, s: unknown) => void), session: null as unknown, answers: [] as (() => Promise<unknown>)[], calls: 0, signals: [] as (AbortSignal | null)[] };
  const chain: any = { select: () => chain, eq: () => chain, limit: () => chain, order: () => chain,
    abortSignal: (s: AbortSignal) => { chain._signal = s; return chain; },
    maybeSingle: () => { state.signals.push(chain._signal ?? null); chain._signal = null; const next = state.answers[state.calls++] ?? (async () => ({ data: null, error: null })); return next(); },
    then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
  const auth = {
    onAuthStateChange: vi.fn((cb: (e: string, s: unknown) => void) => { state.listener = cb; return { data: { subscription: { unsubscribe: () => {} } } }; }),
    getSession: vi.fn(async () => ({ data: { session: state.session }, error: null })),
    getUser: vi.fn(async () => ({ data: { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' } }, error: null })),
    signOut: vi.fn(async () => ({ error: null })), exchangeCodeForSession: vi.fn(), startAutoRefresh: vi.fn(), stopAutoRefresh: vi.fn(),
  };
  return { state, auth, client: { auth, from: () => chain, rpc: async (n: string) => { sb_rpc.calls.push(n); return sb_rpc.answer(n); } } };
});
vi.mock('../../src/auth/client', () => ({ supabase: sb.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
const removed = vi.hoisted(() => [] as string[]);
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async (k: string) => { removed.push(k); } } }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
import { AuthProvider, useAuth } from '../../src/auth/AuthProvider';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
function Probe() { const a = useAuth(); return <div><div data-testid="probe">{a.academy?.name ?? '-'}|{a.academy?.role ?? '-'}|{a.spaces.length}|{a.error}</div><button aria-label="pick s2" onClick={() => a.selectSpace('s2')} /><button aria-label="pick nope" onClick={() => a.selectSpace('nope')} /></div>; }
const flush = async () => { for (let i = 0; i < 15; i++) await act(async () => { await Promise.resolve(); }); };
const probe = () => host.querySelector('[data-testid=probe]')!.textContent ?? '';
const SESSION = { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' }, access_token: 't' };
const ACADEMY = { data: { id: 'a1', name: 'Fictional Clay Studio', timezone: 'Asia/Kolkata', currency: 'INR' }, error: null };
async function mount() {
  sb.state.session = SESSION;
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><AuthProvider><Probe /></AuthProvider></FeedbackProvider>); });
  await flush();
}
beforeEach(() => { sb.state.calls = 0; sb.state.answers = [async () => ACADEMY]; sb.state.signals = []; sb_rpc.calls = []; sb_rpc.answer = () => ({ data: null, error: null }); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const SPACES = [{ id: 'a1', name: 'Fictional Clay Studio', timezone: 'Asia/Kolkata', currency: 'INR', role: 'owner', is_own: true }, { id: 's2', name: 'Sunrise Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: 'coach', is_own: false }];
const pick = async (l: string) => { await act(async () => { (host.querySelector(`[aria-label="${l}"]`) as HTMLElement).click(); }); await flush(); };
describe('AuthProvider location (UX)', () => {
  it('UX-LOC-1 any sign-out forgets the coarse location kept on this device', async () => {
    await mount();
    removed.length = 0;
    await act(async () => { sb.state.listener!('SIGNED_OUT', null); });
    await flush();
    expect(removed).toContain('pp.location.v1');
  });
  it('UX-LOC-2 a token refresh does not forget it', async () => {
    await mount();
    removed.length = 0;
    await act(async () => { sb.state.listener!('TOKEN_REFRESHED', SESSION); });
    await flush();
    expect(removed).not.toContain('pp.location.v1');
  });
});
