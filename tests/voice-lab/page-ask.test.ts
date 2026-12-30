// The Voice lab page and its server: signing in, the one way to ask, and every failure as one plain word (CONTRACT.md section 4). Made-up network, no real address is called.
import { beforeEach, expect, it, vi } from 'vitest';
import { LAB, type Left } from '../../supabase/functions/_shared/voice-lab/contract';
import { createAsk } from '../../admin/voice-lab/ask';
import { createSession, type Keep } from '../../admin/voice-lab/session';

const URL_ = 'https://lab.example', KEY = 'public-key', LEFT: Left = { cloudflare: 19, groq: 3, sarvam: 20 };
type Call = { url: string; init: any };
let calls: Call[], answers: ((c: Call) => Response | Promise<Response>)[], on: boolean, kept: Map<string, string>, left: Left | null, now: number;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const keep: Keep = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); }, removeItem: k => { kept.delete(k); } };
const net = async (url: any, init: any) => { const c = { url: String(url), init }; calls.push(c); const a = answers.shift(); if (!a) throw new Error(`nobody answers ${url}`);
  return new Promise<Response>((ok, no) => { init?.signal?.addEventListener('abort', () => no(init.signal.reason)); if (init?.signal?.aborted) no(init.signal.reason); Promise.resolve(a(c)).then(ok, no); }); };
const signedIn = (until = 1e9) => kept.set('cp_admin', JSON.stringify({ a: 'token-1', r: 'renew-1', until }));
const make = () => { const session = createSession({ url: URL_, key: KEY, fetch: net as typeof fetch, keep, now: () => now }); return { session, ask: createAsk({ session, url: URL_, key: KEY, fetch: net as typeof fetch, online: () => on, left: l => { left = l; } }) }; };
beforeEach(() => { calls = []; answers = []; on = true; kept = new Map(); left = null; now = 1000; signedIn(); });

it('asks the right door with the public key and the person’s own session, and hands the answer on', async () => {
  answers = [() => json({ ok: true, versions: [], left: LEFT })]; const a = await make().ask('prompts', {});
  expect(a).toEqual({ ok: true, versions: [], left: LEFT }); expect(left).toEqual(LEFT);
  expect(calls[0].url).toBe('https://lab.example/functions/v1/voice-lab/prompts'); expect(calls[0].init.method).toBe('POST'); expect(calls[0].init.body).toBe('{}');
  expect(calls[0].init.headers).toEqual({ apikey: KEY, Authorization: 'Bearer token-1', 'Content-Type': 'application/json' });
});
it('sends sound as a form: the browser itself writes the type, with the border between the parts', async () => {
  answers = [() => json({ ok: false, code: 'NO_SPEECH', left: LEFT })]; const f = new FormData(); f.set('engine', 'x');
  expect(await make().ask('transcribe', f)).toEqual({ ok: false, code: 'NO_SPEECH', left: LEFT }); expect(calls[0].init.body).toBe(f); expect(calls[0].init.headers).not.toHaveProperty('Content-Type');
});
it.each([[401, 'SIGN_IN'], [504, 'SLOW'], [546, 'SLOW'], [404, 'PROVIDER'], [500, 'PROVIDER'], [200, 'PROVIDER']])('an answer of the gateway, status %i, is %s', async (status, code) => {
  answers = [() => new Response('<h1>gateway</h1>', { status })]; expect(await make().ask('choice', {})).toEqual({ ok: false, code });
});
it('a code nobody knows is PROVIDER, never shown as it came', async () => { answers = [() => json({ ok: false, code: '<b>x</b>' }, 502)]; expect(await make().ask('choice', {})).toEqual({ ok: false, code: 'PROVIDER' }); });
it('offline: nothing is sent', async () => { on = false; expect(await make().ask('choice', {})).toEqual({ ok: false, code: 'OFFLINE' }); expect(calls).toEqual([]); });
it('the connection breaks: OFFLINE', async () => { answers = [() => { throw new TypeError('Failed to fetch'); }]; expect(await make().ask('choice', {})).toEqual({ ok: false, code: 'OFFLINE' }); });
it('no answer in time is SLOW, stopped by the founder is STOPPED', async () => {
  vi.useFakeTimers(); try {
    answers = [() => new Promise<Response>(() => {}), () => new Promise<Response>(() => {})]; const { ask } = make(); const slow = ask('transcribe', new FormData()); let done = false; void slow.then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(LAB.pageMs.transcribe - 10); expect(done).toBe(false); await vi.advanceTimersByTimeAsync(20); expect(await slow).toEqual({ ok: false, code: 'SLOW' });
    const c = new AbortController(), stopped = ask('feedback', {} as any, c.signal); await vi.advanceTimersByTimeAsync(5); c.abort(); expect(await stopped).toEqual({ ok: false, code: 'STOPPED' });
  } finally { vi.useRealTimers(); }
});
it('a session that ended: SIGN_IN, and the page is told once', async () => {
  answers = [() => json({ ok: false, code: 'SIGN_IN' }, 401)]; const { ask, session } = make(); let told = 0; session.ended(() => { told++; });
  expect(await ask('choice', {})).toEqual({ ok: false, code: 'SIGN_IN' }); expect(session.signedIn()).toBe(false); expect(told).toBe(1); expect(kept.has('cp_admin')).toBe(false);
  expect(await ask('choice', {})).toEqual({ ok: false, code: 'SIGN_IN' }); expect(calls).toHaveLength(1);
});
it('a late refusal of an older session does not end the new one', async () => {
  let answer!: (r: Response) => void; answers = [() => new Promise<Response>(r => { answer = r; }), () => json({}), () => json({ access_token: 'token-9', refresh_token: 'r9', expires_in: 3600 })];
  const { ask, session } = make(), old = ask('choice', {}); await vi.waitFor(() => expect(calls).toHaveLength(1)); session.signOut(); expect(calls[1].url).toBe('https://lab.example/auth/v1/logout?scope=local'); expect(kept.has('cp_admin')).toBe(false); await session.signIn('a@b.c', 'pw');
  answer(json({ ok: false, code: 'SIGN_IN' }, 401)); expect(await old).toEqual({ ok: false, code: 'SIGN_IN' }); expect(session.signedIn()).toBe(true);
});
it('an old session is renewed once for two questions at the same time', async () => {
  signedIn(10); answers = [() => json({ access_token: 'token-2', refresh_token: 'renew-2', expires_in: 3600 }), () => json({ ok: true, choice: null }), () => json({ ok: true, versions: [] })];
  const { ask } = make(); await Promise.all([ask('choice', {}), ask('prompts', {})]);
  expect(calls.map(c => c.url)).toEqual(['https://lab.example/auth/v1/token?grant_type=refresh_token', expect.stringContaining('/choice'), expect.stringContaining('/prompts')]); expect(calls[1].init.headers.Authorization).toBe('Bearer token-2');
  expect(JSON.parse(kept.get('cp_admin')!)).toEqual({ a: 'token-2', r: 'renew-2', until: 1000 + 3540_000 });
});
it('renewing fails for want of a connection: still signed in; refused: signed out', async () => {
  signedIn(10); answers = [() => { throw new TypeError('x'); }, () => json({ error: 'gone' }, 400)]; const { ask, session } = make();
  expect(await ask('choice', {})).toEqual({ ok: false, code: 'OFFLINE' }); expect(session.signedIn()).toBe(true); expect(await ask('choice', {})).toEqual({ ok: false, code: 'SIGN_IN' }); expect(session.signedIn()).toBe(false);
});
it('signing in: plain words for a wrong password, too many tries and no connection', async () => {
  kept.clear(); answers = [() => json({}, 400), () => json({}, 429), () => { throw new TypeError('x'); }, () => json({ access_token: 't', refresh_token: 'r', expires_in: 3600 })]; const { session } = make();
  await expect(session.signIn('a@b.c', 'no')).rejects.toThrow('That e-mail and password do not match.'); await expect(session.signIn('a@b.c', 'no')).rejects.toThrow('Too many tries. Wait a minute.'); await expect(session.signIn('a@b.c', 'no')).rejects.toThrow('No connection. Try again.');
  await session.signIn('a@b.c', 'yes'); expect(session.signedIn()).toBe(true); expect(calls[3].url).toBe('https://lab.example/auth/v1/token?grant_type=password');
});
it('who is an admin: only a clear yes counts', async () => {
  answers = [() => json(true), () => json(false), () => json('true'), () => json({ message: 'x' }, 500), () => { throw new TypeError('x'); }]; const { session } = make();
  expect([await session.admin(), await session.admin(), await session.admin(), await session.admin(), await session.admin()]).toEqual(['yes', 'no', 'no', 'unknown', 'unknown']);
  expect(calls[0].url).toBe('https://lab.example/rest/v1/rpc/library_admin_check'); expect(calls[0].init.headers.Authorization).toBe('Bearer token-1');
});
