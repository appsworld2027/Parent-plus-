// Signing in, the same way and with the same kept session as the other Admin pages (public/admin/courses.js). Public client values only; the server and the database decide who is an admin.
type Ses = { a: string; r: string; until: number };
export type Keep = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type Token = { ok: true; token: string } | { ok: false; code: 'SIGN_IN' | 'OFFLINE' };
export type Session = {
  signedIn(): boolean; /** Throws an Error with words for the founder. */ signIn(email: string, password: string): Promise<void>; signOut(): void;
  /** A session that is still good; renewed when it is old. */ token(): Promise<Token>; /** The server refused this very session: signed out, unless somebody has signed in again meanwhile. */ refused(token: string): void;
  /** Only a clear yes opens the page. */ admin(): Promise<'yes' | 'no' | 'unknown'>; /** Told when the session ended without Sign out. */ ended(then: () => void): void;
};
const PLACE = 'cp_admin';
class Refused extends Error {}

export function createSession(d: { url: string; key: string; fetch: typeof fetch; keep: Keep; now?: () => number }): Session {
  const now = d.now ?? Date.now, told: (() => void)[] = []; let ses: Ses | null = null, renewing: Promise<void> | null = null;
  try { const s = JSON.parse(d.keep.getItem(PLACE) ?? 'null'); ses = s && typeof s.a === 'string' && typeof s.r === 'string' ? s : null; } catch { ses = null; }
  const hold = (s: Ses | null) => { ses = s; try { if (s) d.keep.setItem(PLACE, JSON.stringify(s)); else d.keep.removeItem(PLACE); } catch { /* private window: signed in until the page closes */ } };
  const end = () => { if (!ses) return; hold(null); for (const t of told) t(); };
  async function auth(grant: string, body: unknown): Promise<Ses> {
    const r = await d.fetch(`${d.url}/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: { apikey: d.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) }).catch(() => { throw new Error('No connection. Try again.'); });
    const j = await r.json().catch(() => null) as { access_token?: string; refresh_token?: string; expires_in?: number } | null;
    if (r.ok && j?.access_token) return { a: j.access_token, r: j.refresh_token ?? '', until: now() + ((j.expires_in ?? 3600) - 60) * 1000 };
    if (r.status >= 500) throw new Error('Signing in does not work just now. Try again.'); throw new Refused(r.status === 429 ? 'Too many tries. Wait a minute.' : 'That e-mail and password do not match.');
  }
  async function token(): Promise<Token> {
    if (!ses) return { ok: false, code: 'SIGN_IN' };
    if (now() >= ses.until) {
      const old = ses;
      renewing ??= auth('refresh_token', { refresh_token: old.r }).then(s => { if (ses === old) hold(s); }, (e: unknown) => { if (e instanceof Refused && ses === old) end(); else if (ses === old) throw e; }).finally(() => { renewing = null; });
      try { await renewing; } catch { return { ok: false, code: 'OFFLINE' }; }
    }
    return ses ? { ok: true, token: ses.a } : { ok: false, code: 'SIGN_IN' };
  }
  return {
    signedIn: () => !!ses, token, refused(t) { if (ses?.a === t) end(); }, ended(then) { told.push(then); },
    async signIn(email, password) { hold(await auth('password', { email, password })); },
    signOut() { const s = ses; hold(null); if (s) void Promise.resolve(d.fetch(`${d.url}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: d.key, Authorization: `Bearer ${s.a}` } })).catch(() => undefined); },
    async admin() {
      const t = await token(); if (!t.ok) return 'unknown';
      try {
        const r = await d.fetch(`${d.url}/rest/v1/rpc/library_admin_check`, { method: 'POST', headers: { apikey: d.key, Authorization: `Bearer ${t.token}`, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(20_000) });
        if (r.status === 401) { if (ses?.a === t.token) end(); return 'unknown'; }
        return r.ok ? ((await r.json()) === true ? 'yes' : 'no') : 'unknown';
      } catch { return 'unknown'; }
    },
  };
}
