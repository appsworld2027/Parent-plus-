// @vitest-environment happy-dom
// QA-DEF-14970 and 14972: a reset link changes the password of its own account and no other, whoever signs in to this browser meanwhile; a refused link never opens the new-password page. Fictional accounts only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const sb = vi.hoisted(() => {
  const state: { cb: null | ((e: string, s: unknown) => void); store: any; exchange: () => Promise<any>; kept: Map<string, string>; slow?: (key: string) => Promise<void> | void } = { cb: null, store: null, exchange: async () => ({ data: {}, error: null }), kept: new Map() };
  const chain: any = { select: () => chain, eq: () => chain, abortSignal: () => chain, maybeSingle: async () => ({ data: null, error: null }), limit: () => chain, order: () => chain, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
  const auth = {
    onAuthStateChange: (cb: (e: string, s: unknown) => void) => { state.cb = cb; return { data: { subscription: { unsubscribe: () => {} } } }; },
    getSession: vi.fn(async () => ({ data: { session: state.store }, error: null })), getUser: vi.fn(async () => ({ data: { user: state.store?.user ?? null }, error: null })),
    signOut: vi.fn(async () => { state.store = null; state.cb?.('SIGNED_OUT', null); return { error: null }; }), updateUser: vi.fn(async () => ({ error: null })),
    exchangeCodeForSession: vi.fn(() => state.exchange()), startAutoRefresh: vi.fn(), stopAutoRefresh: vi.fn(),
  };
  return { state, auth, client: { auth, from: () => chain, rpc: async () => ({ data: null, error: null }) } };
});
vi.mock('../../src/auth/client', () => ({ supabase: sb.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/config', async load => ({ ...await load<object>(), appConfig: { configured: true, environment: 'test', url: 'https://login.example.test', publishableKey: 'sb_publishable_fictional' } }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => { const v = sb.state.kept.get(k) ?? null; await sb.state.slow?.(k); return v; }, setItem: async (k: string, v: string) => { sb.state.kept.set(k, v); }, removeItem: async (k: string) => { sb.state.kept.delete(k); } } }));
const page = vi.hoisted(() => ({ reopen: vi.fn() })); vi.mock('../../src/auth/reopen', () => page);
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
import { AuthProvider, LINK_UNUSABLE, useAuth } from '../../src/auth/AuthProvider';
import { seen as screens } from '../../src/v6/shell/seen';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const KEPT = 'parentplus.recovery.pending.v1';
const jwt = (sid: string) => `h.${btoa(JSON.stringify({ session_id: sid })).replace(/=/g, '')}.s`;
const of = (name: string, sid = `${name}-1`) => ({ access_token: jwt(sid), refresh_token: `r-${sid}`, user: { id: name, email: `${name}@example.test`, email_confirmed_at: '2026-12-01T00:00:00Z' } });
const ASHA = of('asha'), RAVI = of('ravi');
let host: HTMLDivElement, root: Root, auth: ReturnType<typeof useAuth>, seen: string[], sent: { url: string; method?: string; key: string | null; body: any }[], answer: (url: string) => Response;
function Probe() { auth = useAuth(); const who = auth.recovery ? auth.resetOf?.email ?? 'nobody named' : ''; if (who && seen.at(-1) !== who) seen.push(who); return null; }
const flush = async () => { for (let i = 0; i < 25; i++) await act(async () => { await Promise.resolve(); }); };
const mount = async () => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => { root.render(<FeedbackProvider><AuthProvider><Probe /><ActionFeedback /></AuthProvider></FeedbackProvider>); }); await flush(); };
const link = () => globalThis.history.replaceState({}, '', '/auth/recovery?module=coach&code=fictional');
const good = (s: typeof ASHA) => { sb.state.exchange = async () => { sb.state.store = s; sb.state.cb?.('PASSWORD_RECOVERY', s); return { data: { session: s, user: s.user }, error: null }; }; };
/** Somebody signs in in another tab; this tab hears of it when it is looked at again. */
const otherTab = async (s: typeof ASHA | null, heard = true) => { sb.state.store = s; if (heard) await act(async () => { sb.state.cb?.(s ? 'SIGNED_IN' : 'SIGNED_OUT', s); }); await flush(); };
const save = async (p = 'eight888') => { let r: any; await act(async () => { r = await auth.saveNewPassword(p).catch(e => ({ failed: e })); }); await flush(); return r; };
const puts = () => sent.filter(c => c.method === 'PUT');
beforeEach(() => { Object.assign(sb.state, { store: null, slow: undefined }); sb.state.kept.clear(); seen = []; sent = []; answer = () => new Response('{}', { status: 200 }); for (const f of [sb.auth.signOut, sb.auth.updateUser]) f.mockClear();
  vi.stubGlobal('fetch', async (url: string, o: RequestInit) => { sent.push({ url: String(url), method: o.method, key: new Headers(o.headers).get('authorization'), body: o.body ? JSON.parse(String(o.body)) : null }); return answer(String(url)); }); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); globalThis.history.replaceState({}, '', '/'); });

describe('the password of the account of the link (QA-DEF-14970)', () => {
  it('is saved with the key of the link; every other device is signed out', async () => {
    link(); good(RAVI); await mount(); expect(seen).toEqual(['ravi@example.test']);
    expect(await save()).toEqual({ othersEnded: true, otherAccount: false });
    expect(sent).toEqual([{ url: 'https://login.example.test/auth/v1/user', method: 'PUT', key: `Bearer ${RAVI.access_token}`, body: { password: 'eight888' } }, { url: 'https://login.example.test/auth/v1/logout?scope=others', method: 'POST', key: `Bearer ${RAVI.access_token}`, body: null }]);
    expect(sb.auth.updateUser).not.toHaveBeenCalled();
  });
  for (const heard of [true, false]) it(`stays the one that changes when somebody else signs in in another tab (${heard ? 'this tab heard of it' : 'this tab did not hear of it'})`, async () => {
    link(); good(RAVI); await mount(); await otherTab(ASHA, heard); expect(seen).toEqual(['ravi@example.test']); expect(auth.recovery).toBe(true);
    expect(await save()).toEqual({ othersEnded: true, otherAccount: true }); expect(puts().map(c => c.key)).toEqual([`Bearer ${RAVI.access_token}`]);
    expect(sent.map(c => c.key)).not.toContain(`Bearer ${ASHA.access_token}`); expect(sb.auth.signOut).not.toHaveBeenCalled();
  });
  it('stays open when this tab looks for itself before it hears who signed in: it does not open again as the other coach', async () => {
    link(); good(RAVI); await mount(); await otherTab(ASHA, false); page.reopen.mockClear(); await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await flush(); await act(() => new Promise(r => setTimeout(r, 5)));
    expect(page.reopen).not.toHaveBeenCalled(); expect(auth.recovery).toBe(true); expect(auth.session?.user.id).toBe('ravi'); expect(await save()).toEqual({ othersEnded: true, otherAccount: true }); expect(puts().map(c => c.key)).toEqual([`Bearer ${RAVI.access_token}`]);
  });
  for (const [how, end] of [['saved', () => save()], ['cancelled', () => act(async () => { await auth.logout({ keepDrafts: true }); })]] as const) it(`${how} while somebody else is signed in: what the screens of the link's account had read is forgotten before the other coach stands there, also when this tab never heard of the sign-in`, async () => {
    link(); good(RAVI); await mount(); const forgotten = vi.spyOn(screens, 'forget'); await otherTab(ASHA, false); expect(forgotten).not.toHaveBeenCalled(); await end(); await flush(); expect(auth.session?.user.id).toBe('asha'); expect(forgotten).toHaveBeenCalledTimes(1); forgotten.mockRestore();
  });
  it('a renewed key of the same account is used', async () => {
    link(); good(RAVI); await mount(); const fresh = of('ravi', 'ravi-2'); await act(async () => { sb.state.store = fresh; sb.state.cb?.('TOKEN_REFRESHED', fresh); }); await save(); expect(puts().map(c => c.key)).toEqual([`Bearer ${fresh.access_token}`]);
  });
  it('a refusal is handed on with its code, and the page stays', async () => {
    link(); good(RAVI); await mount(); answer = () => new Response(JSON.stringify({ code: 422, error_code: 'weak_password', msg: 'x' }), { status: 422 });
    expect(await save()).toEqual({ failed: expect.objectContaining({ code: 'weak_password', status: 422 }) }); expect(auth.recovery).toBe(true); expect(sent).toHaveLength(1);
  });
  it('Cancel ends the sign-in of the link only: who signed in in another tab stays', async () => {
    link(); good(RAVI); await mount(); await otherTab(ASHA); await act(async () => { await auth.logout({ keepDrafts: true }); }); await flush();
    expect(auth.recovery).toBe(false); expect(auth.session?.user.id).toBe('asha'); expect(sb.auth.signOut).not.toHaveBeenCalled(); expect(sent.map(c => [c.url.split('/').pop(), c.key])).toEqual([['logout?scope=local', `Bearer ${RAVI.access_token}`]]); expect(sb.state.kept.has(KEPT)).toBe(false);
  });
});
describe('a refused link (QA-DEF-14972)', () => {
  for (const how of ['refused', 'no connection'] as const) it(`leaves a signed-in coach where they are (${how})`, async () => {
    sb.state.store = ASHA; link(); let end = () => {}; const wait = new Promise<void>(r => { end = r; });
    sb.state.exchange = async () => { await wait; if (how === 'no connection') throw new TypeError('Failed to fetch'); return { data: {}, error: { code: 'flow_state_expired', status: 403 } }; };
    await mount(); expect(auth.recovery).toBe(false); await act(async () => { end(); }); await flush();
    expect(seen).toEqual([]); expect(auth.session?.user.id).toBe('asha'); expect(sb.state.kept.has(KEPT)).toBe(false); expect(document.body.textContent).toContain(LINK_UNUSABLE);
  });
  it('closed while the link was being checked: the same sign-in is not asked for a new password, a new one is', async () => {
    sb.state.store = ASHA; link(); sb.state.exchange = () => new Promise(() => {}); await mount(); const note = sb.state.kept.get(KEPT)!; expect(note).toMatch(/^pending/); act(() => root.unmount());
    globalThis.history.replaceState({}, '', '/'); await mount(); expect(seen).toEqual([]); expect(sb.state.kept.has(KEPT)).toBe(false); act(() => root.unmount());
    sb.state.kept.set(KEPT, note); sb.state.store = of('asha', 'asha-2'); await mount(); expect(seen).toEqual(['asha@example.test']);
  });
  it('does not end a reset that was already under way', async () => {
    sb.state.store = RAVI; sb.state.kept.set(KEPT, 'ravi'); link(); sb.state.exchange = async () => ({ data: {}, error: { status: 403 } }); await mount(); expect(auth.recovery).toBe(true); expect(sb.state.kept.get(KEPT)).toBe('ravi');
  });
  it('never answered, nobody signed in: after a reload whoever signs in with a password is not asked for a new one (QA-DEF-14975)', async () => {
    link(); sb.state.exchange = () => new Promise(() => {}); await mount(); expect(sb.state.kept.get(KEPT)).toBe('pending'); act(() => root.unmount());
    globalThis.history.replaceState({}, '', '/'); await mount(); expect(sb.state.kept.has(KEPT)).toBe(false); await otherTab(ASHA); expect(auth.session?.user.id).toBe('asha'); expect(seen).toEqual([]);
  });
  it('still being checked, nobody signed in: who signs in with a password meanwhile is not asked for a new one (QA-DEF-14975)', async () => {
    link(); let end = () => {}; const wait = new Promise<void>(r => { end = r; }); sb.state.exchange = async () => { await wait; return { data: {}, error: { status: 403 } }; }; await mount(); await otherTab(ASHA);
    await act(async () => { end(); }); await flush(); expect(seen).toEqual([]); expect(auth.recovery).toBe(false); expect(sb.state.kept.has(KEPT)).toBe(false);
  });
  it('still being checked, somebody signs in with a password and loads the page again: not asked for a new one (QA-DEF-14975)', async () => {
    link(); sb.state.exchange = () => new Promise(() => {}); await mount(); await otherTab(ASHA); act(() => root.unmount());
    globalThis.history.replaceState({}, '', '/'); await mount(); expect(auth.session?.user.id).toBe('asha'); expect(seen).toEqual([]); expect(sb.state.kept.has(KEPT)).toBe(false);
  });
  for (const older of ['nobody', 'the same account, an older sign-in'] as const) it(`a link answered while the older note is still being read is finished after a reload (${older} was signed in; QA-DEF-14982)`, async () => {
    // The clean-up has read the older note; before it removes it, the link signs in and writes its own.
    const asha1 = of('asha', 'asha-1'), before = older === 'nobody' ? null : asha1; sb.state.store = before; sb.state.kept.set(KEPT, before ? 'pending:asha-1' : 'pending');
    let first = true, free = () => {}; const wait = new Promise<void>(r => { free = r; }); sb.state.slow = k => { if (k === KEPT && first) { first = false; return wait; } };
    await mount(); await act(async () => { sb.state.store = RAVI; sb.state.cb?.('PASSWORD_RECOVERY', RAVI); }); await flush(); expect(sb.state.kept.get(KEPT)).toBe('ravi');
    await act(async () => { free(); }); await flush(); expect(sb.state.kept.get(KEPT)).toBe('ravi');
    act(() => root.unmount()); sb.state.slow = undefined; seen = []; await mount(); expect(seen).toEqual(['ravi@example.test']);
  });
  // The key says how it was signed in (auth-js: `amr`). Timing can no longer mistake a password sign-in for the link's own (backlog A11).
  for (const [how, asked] of [['password', []], ['recovery', ['asha@example.test']]] as const) it(`the note of a link nobody answered, and a sign-in by ${how} stored before the page was loaded again: ${asked.length ? 'asked' : 'not asked'} for a new password`, async () => {
    sb.state.kept.set(KEPT, 'pending'); sb.state.store = { ...ASHA, access_token: `h.${btoa(JSON.stringify({ session_id: 'asha-9', amr: [{ method: how, timestamp: 1 }] })).replace(/=/g, '')}.s` };
    await mount(); expect(seen).toEqual(asked); expect(sb.state.kept.get(KEPT)).toBe(asked.length ? 'asha' : undefined);
  });
  it('a link that did sign in is still finished after a stop before its account was noted (RC-03)', async () => {
    sb.state.kept.set(KEPT, 'pending'); sb.state.store = RAVI; await mount(); expect(seen).toEqual(['ravi@example.test']);
  });
});
