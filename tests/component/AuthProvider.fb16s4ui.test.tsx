// @vitest-environment happy-dom
// FB16 S4a-UI (D1, CP-A7): the shell learns the caller's spaces (own first) and can switch the open space. Fictional ids only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const sb_rpc = vi.hoisted(() => ({ calls: [] as string[], answer: (_n: string): Promise<unknown> | unknown => ({ data: null, error: null }) }));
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
  return { state, auth, client: { auth, from: () => chain, rpc: async (n: string) => { sb_rpc.calls.push(n); return sb_rpc.answer(n); } } };
});
vi.mock('../../src/auth/client', () => ({ supabase: sb.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
const kept = vi.hoisted(() => new Map<string, string>());
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => kept.get(k) ?? null, setItem: async (k: string, v: string) => { kept.set(k, v); }, removeItem: async (k: string) => { kept.delete(k); } } }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
import { AuthProvider, useAuth } from '../../src/auth/AuthProvider';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
function Probe() { const a = useAuth(); return <div><div data-testid="probe">{a.academy?.name ?? '-'}|{a.academy?.role ?? '-'}|{a.spaces.length}|{a.error}</div><button aria-label="pick s2" onClick={() => a.selectSpace('s2')} /><button aria-label="pick a1" onClick={() => a.selectSpace('a1')} /><button aria-label="pick nope" onClick={() => a.selectSpace('nope')} /></div>; }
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
beforeEach(() => { kept.clear(); sb.state.calls = 0; sb.state.answers = [async () => ACADEMY]; sb.state.signals = []; sb_rpc.calls = []; sb_rpc.answer = () => ({ data: null, error: null }); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const SPACES = [{ id: 'a1', name: 'Fictional Clay Studio', timezone: 'Asia/Kolkata', currency: 'INR', role: 'owner', is_own: true }, { id: 's2', name: 'Sunrise Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: 'coach', is_own: false }];
const pick = async (l: string) => { await act(async () => { (host.querySelector(`[aria-label="${l}"]`) as HTMLElement).click(); }); await flush(); };
describe('AuthProvider spaces (FB16 S4a-UI)', () => {
  it('S1 own space stays open first; the list of spaces is exposed and my_spaces is asked once', async () => {
    sb_rpc.answer = n => n === 'my_spaces' ? { data: SPACES, error: null } : { data: null, error: null };
    await mount(); expect(probe()).toBe('Fictional Clay Studio|owner|2|'); expect(sb_rpc.calls.filter(c => c === 'my_spaces')).toHaveLength(1);
  });
  it('S2 choosing a listed space opens it with the caller\'s role there; an unknown id changes nothing', async () => {
    sb_rpc.answer = n => n === 'my_spaces' ? { data: SPACES, error: null } : { data: null, error: null };
    await mount(); await pick('pick nope'); expect(probe()).toBe('Fictional Clay Studio|owner|2|');
    await pick('pick s2'); expect(probe()).toBe('Sunrise Academy|coach|2|');
  });
  it('S3 a failing or missing my_spaces never breaks sign-in: no spaces, the workspace still opens', async () => {
    sb_rpc.answer = n => { if (n === 'my_spaces') throw new Error('function missing'); return { data: null, error: null }; };
    await mount(); expect(probe()).toBe('Fictional Clay Studio|owner|0|');
    await pick('pick s2'); expect(probe()).toBe('Fictional Clay Studio|owner|0|');
  });
  const again = async () => { if (host.isConnected) { act(() => root.unmount()); host.remove(); } sb.state.calls = 0; sb.state.answers = [async () => ACADEMY]; await mount(); };
  const listed = (rows: unknown[] = SPACES) => { sb_rpc.answer = n => n === 'my_spaces' ? { data: rows, error: null } : { data: null, error: null }; };
  it('S4 the academy that was open is open again after a reload, and so is the own one after going back (QA-DEF-13496)', async () => {
    listed(); await mount(); await pick('pick s2'); await again(); expect(probe()).toBe('Sunrise Academy|coach|2|'); await pick('pick a1'); await again(); expect(probe()).toBe('Fictional Clay Studio|owner|2|');
  });
  it('S5 taken away meanwhile, or not known: the own academy opens; the role is always the one the server says now (QA-DEF-13496)', async () => {
    listed(); await mount(); await pick('pick s2'); listed([SPACES[0], { ...SPACES[1], role: 'admin' }]); await again(); expect(probe()).toBe('Sunrise Academy|admin|2|');
    sb_rpc.answer = () => { throw new Error('down'); }; await again(); expect(probe()).toBe('Fictional Clay Studio|owner|0|'); // asked again next time
    listed([SPACES[0]]); await again(); expect(probe()).toBe('Fictional Clay Studio|owner|1|'); listed(); await again(); expect(probe()).toBe('Fictional Clay Studio|owner|2|');
  });
  it('S6 another person on this device never opens the first one’s choice (QA-DEF-13496)', async () => {
    listed(); await mount(); await pick('pick s2'); const [key, value] = [...kept].find(([, v]) => v.includes('s2'))!; kept.set(key, value.replace(/1{8}/, '2'.repeat(8))); await again(); expect(probe()).toBe('Fictional Clay Studio|owner|2|');
  });
  it('S7 signing out forgets it (QA-DEF-13496)', async () => {
    listed(); await mount(); await pick('pick s2'); const heard = (sb.auth.onAuthStateChange as any).mock.calls.at(-1)[0]; await act(async () => { heard('SIGNED_OUT', null); }); await flush(); expect([...kept.values()].some(v => v.includes('s2'))).toBe(false);
  });
  it('S8 signed in at the sign-up address: a reload, or signing out later, no longer opens Create account (QA-DEF-13002)', async () => {
    listed(); await mount(); for (const [at, then] of [['/coach/signup?ref=x', '/?ref=x'], ['/signup/', '/'], ['/c/some-page', '/c/some-page'], ['/', '/']] as const) { globalThis.history.replaceState({}, '', at); await again(); expect(globalThis.location.pathname + globalThis.location.search).toBe(then); } globalThis.history.replaceState({}, '', '/');
  });
});
