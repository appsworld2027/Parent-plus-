// Review of #978, B1 and B2 (S5-A4-13, 14): signing out ends the sign-in on the phone before anything is asked of the network, and nothing of it is left or comes back, whichever tab writes. The real client, a pretend server. Fictional data only.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('expo-secure-store', () => ({}));
vi.mock('../src/start/polyfills', () => ({}));
vi.mock('../src/config', () => ({ appConfig: { configured: true, url: 'https://example.supabase.co', publishableKey: 'sb_publishable_example_public_test_key', environment: 'production' } }));

const KEY = 'sb-example-auth-token', b = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');
const of = (sid: string, n: number, seconds: number, user = 'u1') => { const at = Math.floor(Date.now() / 1000) + seconds; return { access_token: `${b({ alg: 'HS256' })}.${b({ exp: at, iat: at - 3600, session_id: sid, sub: user })}.s${n}`, refresh_token: `secret-${sid}-${n}`, expires_in: 3600, expires_at: at, token_type: 'bearer', user: { id: user, aud: 'authenticated', email: 'coach@example.test' } }; };
class Area { m = new Map<string, string>(); room = Infinity; get length() { return this.m.size; } key(i: number) { return [...this.m.keys()][i] ?? null; } getItem(k: string) { return this.m.get(k) ?? null; } removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { if ([...this.m].reduce((n, [x, y]) => n + (x === k ? 0 : x.length + y.length), k.length + v.length) > this.room) throw new DOMException('full', 'QuotaExceededError'); this.m.set(k, v); } }
let kept: Area, tab: Area, asked: string[], server: (url: string) => Promise<Response>, heard: Set<(e: { key: string | null }) => void>;
type Client = NonNullable<(typeof import('../src/auth/client'))['supabase']>; let open: Client[];
/** One more tab of the same browser: its own memory and its own tab storage. */
const start = async (own = new Area()) => { vi.resetModules(); vi.stubGlobal('sessionStorage', tab = own); const c = (await import('../src/auth/client')).supabase!; open.push(c); return c.auth; };
const signedIn = async (sid: string, seconds: number) => { const auth = await start(); await (auth as any)._saveSession(of(sid, 1, seconds)); return auth; };
const left = () => [...kept.m, ...tab.m].filter(x => /secret-|coach@example/.test(decodeURIComponent(x.join(' ')))).length, soon = () => new Promise(r => setTimeout(r, 0));
const who = async (auth: Client['auth']) => (await auth.getSession()).data.session?.refresh_token ?? null;
beforeEach(() => { kept = new Area(); asked = []; open = []; heard = new Set(); vi.stubGlobal('localStorage', kept); server = async () => new Response(null, { status: 204 });
  vi.stubGlobal('addEventListener', (n: string, f: any) => { if (n === 'storage') heard.add(f); }); vi.stubGlobal('fetch', async (u: string) => { asked.push(String(u)); return server(String(u)); }); });
afterEach(async () => { for (const c of open) await c.auth.dispose(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

for (const scope of ['local', 'global'] as const) it(`an old sign-in and a network that never answers, ${scope}: gone from the phone at the tap, and the app is told`, async () => {
  const auth = await signedIn('one', 3600); await auth.getSession(); await (auth as any)._saveSession(of('one', 2, -3600)); server = () => new Promise(() => undefined); asked = []; const said: string[] = []; auth.onAuthStateChange(e => { said.push(e); }); expect(left()).toBe(1);
  void auth.signOut({ scope }); for (let i = 0; i < 3; i++) await Promise.resolve(); expect(left()).toBe(0); // the page may be closed now
  await soon(); expect(said).toContain('SIGNED_OUT'); const next = await start(); expect(await who(next)).toBeNull();
});
it('the server is told afterwards; with an old key it is renewed once for that, in memory only', async () => {
  const auth = await signedIn('one', 3600); await auth.signOut({ scope: 'local' }); await soon(); expect(asked.filter(u => u.includes('/logout?scope=local'))).toHaveLength(1);
  const old = await signedIn('two', 3600); await old.getSession(); await (old as any)._saveSession(of('two', 2, -3600)); asked = []; server = async u => u.includes('/token') ? Response.json(of('two', 3, 3600)) : new Response(null, { status: 204 });
  await old.signOut({ scope: 'global' }); await vi.waitFor(() => expect(asked.map(u => u.split('/v1/')[1])).toEqual(['token?grant_type=refresh_token', 'logout?scope=global'])); await soon(); expect(left()).toBe(0);
});
it('"others" leaves this phone alone', async () => { const auth = await signedIn('one', 3600); await auth.signOut({ scope: 'others' }); expect(left()).toBe(1); expect(asked.join()).toContain('scope=others'); });
it('two tabs that write the renewed sign-in at the same moment leave one copy, and none after the sign-out', async () => {
  const a = await signedIn('one', 3600), c = await start(); for (let i = 2; i < 9; i++) await Promise.all([(a as any)._saveSession(of('one', i, 3600)), (c as any)._saveSession(of('one', i + 10, 3600))]);
  expect(left()).toBe(1); await a.signOut({ scope: 'local' }); expect(left()).toBe(0);
});
it('a late write of another tab: it is refused, and a new sign-in of the same coach is not', async () => {
  const a = await signedIn('one', 3600), c = await start(); await a.signOut({ scope: 'local' }); await (c as any)._saveSession(of('one', 5, 3600)); expect(left()).toBe(0); expect(await who(c)).toBeNull();
  await (c as any)._saveSession(of('two', 1, 3600)); expect(await who(c)).toBe('secret-two-1');
});
it('a tab that had not yet heard of the sign-out when it wrote: it goes as soon as any tab hears of it, or at the next opening', async () => {
  const a = await signedIn('one', 3600), before = kept.getItem(KEY)!; await a.signOut({ scope: 'local' }); kept.setItem(KEY, before); heard.forEach(f => f({ key: KEY })); expect(left()).toBe(0);
  kept.setItem(KEY, before); await start(); expect(left()).toBe(0);
});
for (const [what, ask] of [['a read', (c: Client) => c.from('academies').select('id')], ['a write', (c: Client) => c.rpc('save_class_review', { words: 'x' })], ['a new password', (c: Client) => c.auth.updateUser({ password: 'fictional-1' })]] as const) it(`S5-A4-17: a second coach has signed in beside this window: ${what} of the first one's page does not leave as the second, and the page is told to look`, async () => {
  await signedIn('one', 3600); const c = open.at(-1)!, { showing } = await import('../src/auth/shown'), { onSignInChanged } = await import('../src/auth/sessionSignals'), look = vi.fn(); onSignInChanged(look); server = async () => Response.json({ id: 'u1' });
  showing('u1'); asked = []; await ask(c); expect(asked).toHaveLength(1); expect(look).not.toHaveBeenCalled();
  await (c.auth as any)._saveSession(of('two', 1, 3600, 'u2')); asked = []; const { error } = await ask(c); expect(error).toBeTruthy(); expect(asked).toEqual([]); expect(look).toHaveBeenCalled();
  showing('u2'); await ask(c); expect(asked).toHaveLength(1); // this page is the second coach's now
});
it('S5-A4-09: the browser tells of a sign-in that was written beside this window: the page is told to look, and not for other entries', async () => {
  await start(); const { onSignInChanged } = await import('../src/auth/sessionSignals'), look = vi.fn(); onSignInChanged(look); heard.forEach(f => f({ key: 'other' })); expect(look).not.toHaveBeenCalled(); heard.forEach(f => f({ key: KEY })); expect(look).toHaveBeenCalledTimes(1);
});
it('no room in the browser: the coach signs in all the same, the page can be loaded again, and signing out empties the tab too', async () => {
  kept.room = 200; const auth = await signedIn('one', 3600); expect(await who(auth)).toBe('secret-one-1'); const again = await start(tab); expect(await who(again)).toBe('secret-one-1'); await again.signOut({ scope: 'local' }); expect(left()).toBe(0);
});
it('just enough room for one: a renewal fits, because it takes the place of the one before', async () => { const auth = await signedIn('one', 3600); kept.room = [...kept.m].join('').length + 200; await (auth as any)._saveSession(of('one', 2, 3600)); expect(kept.length).toBe(1); expect(await who(auth)).toBe('secret-one-2'); });
