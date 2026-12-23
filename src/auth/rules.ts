export type AuthMode = 'login' | 'signup' | 'recover' | 'updatePassword';

export const MAX_PASSWORD_BYTES = 72;
// Founder 16 Dec 2026 (FB16-A1): 6 is the lowest length the login service accepts; easy sign-up until launch (DEBT-21).
export const MIN_PASSWORD_CHARS = 6;
const passwordShort = (min: number) => `Choose a password with at least ${min} characters.`;
export const PASSWORD_SHORT = passwordShort(MIN_PASSWORD_CHARS);
export const PASSWORD_HINT = `At least ${MIN_PASSWORD_CHARS} characters.`;
// V6-SCR-02 asks for at least 8 whenever a coach chooses a password: at sign-up, after a recovery and in Settings. Existing shorter passwords still sign in.
export const V6_MIN_PASSWORD_CHARS = 8;
export const PASSWORD_TOO_LONG = 'Choose a password up to 72 bytes long. Letters in other scripts use more than one byte each.';
export const PASSWORD_WEAK = 'This password is too easy to guess or has appeared in a data leak. Choose a different one.';
/** min: the length this screen asks for when a password is chosen; signing in accepts any length. */
export function validateAuth(mode: AuthMode, email: string, password: string, confirm: string, min = MIN_PASSWORD_CHARS): string | null {
  if (mode !== 'updatePassword' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address.';
  if (mode !== 'recover' && !password) return 'Enter your password.';
  if ((mode === 'signup' || mode === 'updatePassword') && [...password].length < min) return passwordShort(min);
  // D1: the login service keeps only the first 72 bytes, so a longer password is refused, never cut (M21).
  if ((mode === 'signup' || mode === 'updatePassword') && typeof TextEncoder !== 'undefined' && new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return PASSWORD_TOO_LONG;
  if ((mode === 'signup' || mode === 'updatePassword') && password !== confirm) return 'The passwords do not match.';
  return null;
}

export function parseAuthLink(raw: string, webOrigin?: string): { code: string; recovery: boolean; error: boolean; flowId?:string } | null {
  const url = new URL(raw);
  const native = url.protocol === 'parentplus-coach:' && url.host === 'auth';
  const web = !!webOrigin && url.origin === webOrigin;
  const path = native ? url.pathname : web && url.pathname.startsWith('/auth/') ? url.pathname.slice(5) : '';
  if ((!native && !web) || !['/callback', '/recovery'].includes(path)) return null;
  // PKCE exchanges one-time codes, never trusts access tokens from an arbitrary URL.
  const flowIds=url.searchParams.getAll('sb_flow_id'),flowId=flowIds[0];
  const invalidFlow=flowIds.length>1||(flowIds.length===1&&!/^[a-zA-Z0-9_-]{8,64}$/.test(flowId));
  return { code: url.searchParams.get('code') ?? '', recovery: path === '/recovery', error: invalidFlow||url.searchParams.has('error')||url.searchParams.has('error_code'),
    ...(flowId&&!invalidFlow?{flowId}:{}), };
}
// QA-DEF-3305: which message a failed email link shows. Someone already signed in is never told "we could not sign you in"
// (M16); they get M13 and stay in (SS-10). Signed out, a confirmation link keeps M16 (SI-12) and a recovery link M13.
export function linkFailureMessage(kind: 'recovery' | 'confirm', signedIn: boolean): 'M13' | 'M16' {
  return signedIn || kind === 'recovery' ? 'M13' : 'M16';
}
