import { appConfig } from '../config';
import { claims } from './claims';
import { boundedFetch } from './requestBudget';

// A password reset acts on the account of its link and on no other. `supabase.auth.updateUser` takes whatever sign-in the browser holds at that moment,
// and another tab can change it in between (QA-DEF-14970). These calls carry the link's own key, so the login service itself decides whose password it is.
async function call(path: string, method: 'PUT' | 'POST', token: string, body?: unknown) {
  if (!appConfig.url || !appConfig.publishableKey) throw new Error('Login service not configured');
  const r = await boundedFetch((input, init) => fetch(input, init))(`${appConfig.url}/auth/v1/${path}`, { method, headers: { apikey: appConfig.publishableKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (r.ok) return r.json().catch(() => null) as Promise<unknown>;
  const said = await r.json().catch(() => null) as { error_code?: unknown; code?: unknown } | null, code = said?.error_code ?? said?.code;
  throw Object.assign(new Error('Refused by the login service'), { status: r.status, code: typeof code === 'string' ? code : '' });
}
export const setPasswordWithKey = (token: string, password: string) => call('user', 'PUT', token, { password });
/** Best effort: true when the service answered that it is done. */
export const endSessionsWithKey = (token: string, scope: 'others' | 'global' | 'local') => call(`logout?scope=${scope}`, 'POST', token).then(() => true, () => false);

/** Tells the service that a sign-in ended here, from memory only. An old key is renewed once, just to say so. True: the service has ended it. */
export async function endOnServer(stored: string | null, scope: 'global' | 'local'): Promise<boolean> {
  try {
    const s = JSON.parse(stored ?? 'null') as { access_token?: string; refresh_token?: string; expires_at?: number } | null; if (!s?.access_token) return true;
    if (!s.expires_at || s.expires_at * 1000 > Date.now()) return await endSessionsWithKey(s.access_token, scope);
    const next = await call('token?grant_type=refresh_token', 'POST', appConfig.publishableKey!, { refresh_token: s.refresh_token }) as { access_token?: string } | null;
    return !!next?.access_token && await endSessionsWithKey(next.access_token, scope);
  } catch { return false; }
}

/** Which sign-in this is: the same for every renewed key of one sign-in, another one after signing in again. Not a credential. */
export function sessionMark(session: { access_token?: string; user: { id: string } }): string {
  const id = claims(session)?.session_id;
  return typeof id === 'string' && id ? id : session.user.id; // A key that cannot be read: the account has to do.
}

/** True only when the key itself says that a password was typed: such a sign-in never came from a reset link. */
export function signedInByPassword(session: { access_token?: string }): boolean {
  const how = claims(session)?.amr;
  return Array.isArray(how) && how.some(x => (typeof x === 'string' ? x : (x as { method?: unknown } | null)?.method) === 'password');
}
