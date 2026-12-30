// QA-DEF-15045: the sign-in works without the SDK's old `lock` option: no warning, one refresh for all who ask at once, and a coach who signs out during a refresh stays signed out. No server is asked here.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('expo-secure-store', () => ({}));
vi.mock('../src/start/polyfills', () => ({}));
vi.mock('../src/config', () => ({ appConfig: { configured: true, url: 'https://example.supabase.co', publishableKey: 'sb_publishable_example_public_test_key', environment: 'production' } }));

const KEY = 'sb-example-auth-token', part = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url'), user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', email: 'coach@example.test' };
const session = (n: number, seconds: number) => { const at = Math.floor(Date.now() / 1000) + seconds; return { access_token: `${part({ alg: 'HS256' })}.${part({ exp: at, sub: user.id })}.s${n}`, refresh_token: `r${n}`, expires_in: seconds, expires_at: at, token_type: 'bearer', user }; };
const area = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, size: () => m.size, get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null }; };
let asked: string[], answer: () => void, warn: ReturnType<typeof vi.spyOn>, kept: ReturnType<typeof area>;
type Client = NonNullable<(typeof import('../src/auth/client'))['supabase']>; let client: Client | null = null;
const start = async () => (client = (await import('../src/auth/client')).supabase!);
beforeEach(async () => {
  vi.resetModules(); asked = []; kept = area(); vi.stubGlobal('sessionStorage', area()); vi.stubGlobal('localStorage', kept); /* where production keeps it since 29 Dec 2026 */ warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const wait = new Promise<void>(r => { answer = r; });
  vi.stubGlobal('fetch', async (url: string) => { asked.push(String(url)); if (String(url).includes('/token')) { await wait; return Response.json(session(2, 3600)); } return new Response(null, { status: 204 }); });
  const { createSessionStorage } = await import('../src/auth/storage');
  await createSessionStorage({ getItem: async k => kept.getItem(k), setItem: async (k, v) => kept.setItem(k, v), removeItem: async k => kept.removeItem(k) }).setItem(KEY, JSON.stringify(session(1, -60)));
});
afterEach(async () => { await client?.auth.dispose(); client = null; vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const refreshes = () => asked.filter(u => u.includes('grant_type=refresh_token')).length;

it('starts without the warning about the lock', async () => { answer(); await (await start()).auth.getSession(); expect(warn.mock.calls.flat().join(' ')).not.toMatch(/lock/i); });
it('five who ask at once with a session that is over: one refresh, one answer', async () => {
  const auth = (await start()).auth, all = Promise.all(Array.from({ length: 5 }, () => auth.getSession())); await vi.waitFor(() => expect(refreshes()).toBe(1)); answer();
  expect((await all).map(r => r.data.session?.refresh_token)).toEqual(Array(5).fill('r2')); expect(refreshes()).toBe(1);
});
it('signing out while the session is being refreshed: signed out, and nothing comes back', async () => {
  const auth = (await start()).auth, asking = auth.getSession(); await vi.waitFor(() => expect(refreshes()).toBe(1)); const out = auth.signOut({ scope: 'local' }); await new Promise(r => setTimeout(r, 20)); answer(); await out; await asking;
  expect((await auth.getSession()).data.session).toBeNull(); expect(kept.size()).toBe(0);
});
