import { appConfig } from '../config';
import { boundedFetch } from './requestBudget';

// A password reset acts on the account of its link and on no other. `supabase.auth.updateUser` takes whatever sign-in the browser holds at that moment,
// and another tab can change it in between (QA-DEF-14970). These calls carry the link's own key, so the login service itself decides whose password it is.
async function call(path: string, method: 'PUT' | 'POST', token: string, body?: unknown) {
  if (!appConfig.url || !appConfig.publishableKey) throw new Error('Login service not configured');
  const r = await boundedFetch((input, init) => fetch(input, init))(`${appConfig.url}/auth/v1/${path}`, { method, headers: { apikey: appConfig.publishableKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (r.ok) return;
  const said = await r.json().catch(() => null) as { error_code?: unknown; code?: unknown } | null, code = said?.error_code ?? said?.code;
  throw Object.assign(new Error('Refused by the login service'), { status: r.status, code: typeof code === 'string' ? code : '' });
}
export const setPasswordWithKey = (token: string, password: string) => call('user', 'PUT', token, { password });
/** Best effort: true when the service answered that it is done. */
export const endSessionsWithKey = (token: string, scope: 'others' | 'global' | 'local') => call(`logout?scope=${scope}`, 'POST', token).then(() => true, () => false);

/** What the login service wrote into the key; null for a key that cannot be read. */
function claims(session: { access_token?: string }): { session_id?: unknown; amr?: unknown } | null {
  try { return JSON.parse(atob(session.access_token!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return null; }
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
