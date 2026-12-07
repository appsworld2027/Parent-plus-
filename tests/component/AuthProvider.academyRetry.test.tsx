// @vitest-environment happy-dom
// R6 C and G (P114): a signed-in coach whose first academy request hangs must reach the workspace on the automatic retry,
// not "Your workspace could not be loaded". Fictional ids only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const sb = vi.hoisted(() => {
  const state = { session: null as unknown, answers: [] as (() => Promise<unknown>)[], calls: 0, signals: [] as (AbortSignal | null)[] };
  const chain: any = { select: () => chain, eq: () => chain, limit: () => chain, order: () => chain,
    abortSignal: (s: AbortSignal) => { chain._signal = s; return chain; },
    maybeSingle: () => { state.signals.push(chain._signal ?? null); chain._signal = null; const next = state.answers[state.calls++] ?? (async () => ({ data: null, error: null })); return next(); },
    then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
  const auth = {
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: () => {} } } })),
    getSession: vi.fn(async () => ({ data: { session: state.session }, error: null })),
    getUser: vi.fn(async () => ({ data: { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' } }, error: null })),
    signOut: vi.fn(async () => ({ error: null })), exchangeCodeForSession: vi.fn(), startAutoRefresh: vi.fn(), stopAutoRefresh: vi.fn(),
  };
  return { state, auth, client: { auth, from: () => chain, rpc: async () => ({ data: null, error: null }) } };
});
vi.mock('../../src/auth/client', () => ({ supabase: sb.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
import { AuthProvider, useAuth } from '../../src/auth/AuthProvider';
import { ACADEMY_FIRST_TRY_MS } from '../../src/auth/retry';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
function Probe() { const a = useAuth(); return <div data-testid="probe">{a.academy?.name ?? '-'}|{a.error}</div>; }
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
const advance = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); await flush(); };
beforeEach(() => { sb.state.calls = 0; sb.state.answers = []; sb.state.signals = []; vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.useRealTimers(); });
describe('AuthProvider academy load after sign-in (R6 C and G)', () => {
  it('A1 a first academy request that hangs is cut short and the retry loads the workspace', async () => {
    sb.state.answers = [() => new Promise(() => undefined), async () => ACADEMY];
    await mount();
    await advance(ACADEMY_FIRST_TRY_MS + 1_000);
    expect(probe()).toBe('Fictional Clay Studio|');
    expect(sb.state.calls).toBe(2);
    expect(sb.state.signals[0]?.aborted).toBe(true);
  });
  it('A2 a slow abort (after 10 s) is still retried once and the workspace loads', async () => {
    sb.state.answers = [() => new Promise(r => setTimeout(() => r({ data: null, error: { message: 'AbortError: The operation was aborted', code: '' } }), 12_000)), async () => ACADEMY];
    await mount();
    await advance(16_000);
    expect(probe()).toBe('Fictional Clay Studio|');
  });
  it('A3 two failed tries end in the workspace error (fail closed, no third try)', async () => {
    const fail = async () => ({ data: null, error: { message: 'TypeError: Failed to fetch', code: '' } });
    sb.state.answers = [fail, fail, async () => ACADEMY];
    await mount(); await advance(2_000);
    expect(probe()).toContain('Your workspace could not be loaded');
    expect(sb.state.calls).toBe(2);
  });
  it('A4 a permission refusal is not retried and no academy is granted', async () => {
    sb.state.answers = [async () => ({ data: null, error: { message: 'permission denied', code: '42501' } }), async () => ACADEMY];
    await mount(); await advance(2_000);
    expect(probe()).toContain('-|');
    expect(probe()).toContain('could not be loaded');
    expect(sb.state.calls).toBe(1);
  });
});
