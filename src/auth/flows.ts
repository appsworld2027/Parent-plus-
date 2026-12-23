import { validateAuth, PASSWORD_WEAK, PASSWORD_SHORT } from './rules';
import { retryOnceIfTransient } from './retry';

// Pure, browserless auth flow logic with the exact v4 prototype wording (M-numbers from coach-plus-prototype-v4.html).
export const RESEND_WAIT_MS = 60_000;
export const AUTH_COPY = {
  M3: PASSWORD_SHORT,
  M5: PASSWORD_WEAK,
  M7: 'If this email can be registered, a confirmation message will arrive. Open it on this device. Already have an account? Sign in or reset your password.',
  M8: 'Wrong email or password',
  M9: 'Open your confirmation email before signing in.',
  M11: 'We could not reach the server, please try again',
  M12: 'If an account exists, a recovery email will arrive. Open the newest link in this browser or on this device.',
  M17: 'If this email still needs confirming, a new message will arrive.',
  M19: 'Sign out of all devices? You will need to sign in again everywhere. Unsent drafts on this device will be removed.',
  OTP_WRONG: 'That code did not work. Check the newest email, or request a new one.',
  RATE: 'Too many attempts. Please wait a little before trying again.',
  SUPPORT: 'If the email does not arrive, contact Parent Plus support.',
  LINK_OTHER_DEVICE: 'We could not sign you in from this link. Try signing in. If your email is not confirmed yet, request a new link.',
} as const;

// Contract PR ai/contract-signin-wording (founder, 18 Dec 2026): the support reference is never part of the sentence. A plain
// wrong password carries none; every other failure keeps it, shown behind a "Details" fold (AuthGate FieldError).
export const showsReference = (message: string) => message !== AUTH_COPY.M8;
export function splitReference(text: string): { message: string; reference: string } {
  const m = /^([\s\S]*?)\s*Reference: (\S+)\s*$/.exec(text);
  return m ? { message: m[1], reference: m[2] } : { message: text, reference: '' };
}

const codeOf = (e: unknown) => (typeof e === 'object' && e !== null && 'code' in e ? String((e as { code?: unknown }).code) : '');

// Takes the error code, or the whole error. QA-DEF-2802: Supabase's hosted rate limit answers HTTP 429, sometimes with no
// listed code; that is RATE, never M11 or a wrong-password message.
export function describeSignInFailure(codeOrError: unknown): { message: string; needsConfirm: boolean } {
  const c = typeof codeOrError === 'string' ? codeOrError : codeOf(codeOrError);
  const status = typeof codeOrError === 'object' && codeOrError !== null && 'status' in codeOrError ? Number((codeOrError as { status?: unknown }).status) : 0;
  const message = c === 'over_email_send_rate_limit' || c === 'over_request_rate_limit' || status === 429 ? AUTH_COPY.RATE
    : c === 'invalid_credentials' || c === 'invalid_login_credentials' || c === 'user_not_found' || c === 'invalid_grant' ? AUTH_COPY.M8 : c === 'email_not_confirmed' ? AUTH_COPY.M9 : c === 'weak_password' ? AUTH_COPY.M5 : AUTH_COPY.M11;
  return { message, needsConfirm: c === 'email_not_confirmed' };
}

function accountExists(e: unknown) {
  const c = codeOf(e), m = typeof e === 'object' && e !== null && 'message' in e ? String((e as { message?: unknown }).message) : '';
  return c === 'user_already_exists' || c === 'email_exists' || /already (been )?registered/i.test(m);
}
// QA-DEF-1909 + QA-DEF-3804 (P28 review C9): password recovery answers the neutral M12 for success and for every service
// refusal, including a rate limit: Supabase throttles recovery only for existing accounts, so RATE here would reveal one.
// Only a request that got no answer at all (offline: no code, no status) says M11. The support path is a fixed line on
// the recovery screen (AUTH_COPY.SUPPORT), the same in every case.
export function recoverOutcome(error: unknown): { ok: true; message: string } | { ok: false; message: string } {
  if (!error) return { ok: true, message: AUTH_COPY.M12 };
  const c = codeOf(error), status = typeof error === 'object' && error !== null && 'status' in error ? Number((error as { status?: unknown }).status) : 0;
  if ((!c || c === 'undefined') && !(status > 0)) return { ok: false, message: AUTH_COPY.M11 };
  return { ok: true, message: AUTH_COPY.M12 };
}

// ONB-R04 (W2): the service answers a sign-up in four ways (see tests/auth-create-account-outcome.test.ts); every one maps to ONE named next screen.
// "signed-in": a session came back (e-mail confirmation off). "check-email": no session; this covers a new address with confirmation on and, to stay neutral,
// an address that already has an account (obfuscated user or user_already_exists), so the screen never reveals who has an account.
export const CHECK_EMAIL_WHY = 'You see this same screen for every address, new or used before, so nobody can use it to find out who has an account. If no email arrives in a few minutes, you may already have an account: go back and sign in, or reset your password.';
export const SIGNED_IN_WHY = 'Your account is ready. Your email did not need confirming, so you can set up your academy now.';
type SignUpAnswer = { data?: { session?: unknown; user?: { identities?: unknown[] | null } | null } | null; error: unknown };
type SignUpClient = { auth: { signUp: (a: { email: string; password: string; options: { emailRedirectTo: string } }) => Promise<SignUpAnswer> } };
export type CreateAccountResult = { ok: true; message: string; next: 'signed-in' | 'check-email' } | { ok: false; message: string };
// Validates first: a refused password never reaches the service, so no account is created.
export async function createAccountWithNext(client: SignUpClient, i: { email: string; password: string; confirm: string; redirectTo: string }, wait?: () => Promise<void>): Promise<CreateAccountResult> {
  const invalid = validateAuth('signup', i.email, i.password, i.confirm);
  if (invalid) return { ok: false, message: invalid };
  try {
    // P245: one quiet retry when the request itself dropped (no service code); a service refusal is never retried.
    const r = await retryOnceIfTransient(() => client.auth.signUp({ email: i.email.trim().toLowerCase(), password: i.password, options: { emailRedirectTo: i.redirectTo } }), wait);
    // QA-DEF-1909/2110/2801: an existing account gets the same neutral M7 as a new address, never a connection error.
    if (r.error && !accountExists(r.error)) return { ok: false, message: describeSignInFailure(r.error).message };
    const signedIn = !r.error && !!r.data?.session;
    return { ok: true, message: AUTH_COPY.M7, next: signedIn ? 'signed-in' : 'check-email' };
  } catch { return { ok: false, message: AUTH_COPY.M11 }; }
}

// Same call without the next-screen field, for callers (and independent tests) that only need ok and the message.
export async function createAccount(client: SignUpClient, i: { email: string; password: string; confirm: string; redirectTo: string }, wait?: () => Promise<void>): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  const r = await createAccountWithNext(client, i, wait);
  return r.ok ? { ok: true, message: r.message } : r;
}

export function resendState(until: number, now: number) {
  const wait = Math.max(0, Math.ceil((until - now) / 1000));
  return { wait, allowed: wait === 0, label: wait > 0 ? `Resend confirmation email in ${wait} s` : 'Resend confirmation email' };
}
// A stored wait survives a reload, but never longer than one wait period (a bad value cannot lock a coach out).
export function restoreResendUntil(stored: string | null, now: number): number {
  const t = Number(stored);
  return Number.isFinite(t) && t > 0 ? Math.min(t, now + RESEND_WAIT_MS) : 0;
}
type ResendClient = { auth: { resend: (a: { type: 'signup'; email: string; options: { emailRedirectTo: string } }) => Promise<{ error: unknown }> } };
export async function resendConfirmation(client: ResendClient, i: { email: string; until: number; now: number; redirectTo: string }): Promise<{ ok: boolean; message: string; until: number }> {
  if (!resendState(i.until, i.now).allowed) return { ok: false, message: '', until: i.until };
  const started = i.now + RESEND_WAIT_MS;
  try {
    const r = await client.auth.resend({ type: 'signup', email: i.email.trim().toLowerCase(), options: { emailRedirectTo: i.redirectTo } });
    // A send limit is only reached by an account that needs confirming; the neutral M17 never reveals that.
    if (r.error && codeOf(r.error) !== 'over_email_send_rate_limit') return { ok: false, message: describeSignInFailure(r.error).message, until: i.until };
    return { ok: true, message: AUTH_COPY.M17, until: started };
  } catch { return { ok: false, message: AUTH_COPY.M11, until: i.until }; }
}

const plural = (n: number, one: string) => `${n} unsent ${one} draft${n === 1 ? '' : 's'}`;
export function unsentSummary(i: { attendance: number; observation: number; voice?: number; /** Anything else kept only on this device. */ other?: boolean; unreadable?: boolean }): { warn: boolean; lines: string[] } {
  if (i.unreadable) return { warn: true, lines: ['Some device drafts could not be checked'] };
  const voice = i.voice ?? 0;
  const lines = [...(i.attendance > 0 ? [plural(i.attendance, 'attendance')] : []), ...(i.observation > 0 ? [plural(i.observation, 'observation')] : []), ...(voice > 0 ? [plural(voice, 'voice')] : []), ...(i.other ? ['work not saved yet'] : [])];
  return { warn: lines.length > 0, lines };
}
// S-46: unsent drafts stay locked to their coach for 7 days; exactly 7 days is still kept. An unreadable or future timestamp is kept (fail closed: never delete what cannot be judged).
const LOCK_MS = 7 * 24 * 60 * 60 * 1000;
export function voiceDraftLock(createdAt: string, now: number): 'locked' | 'expired' {
  const t = Date.parse(createdAt);
  return Number.isFinite(t) && now - t > LOCK_MS ? 'expired' : 'locked';
}
// Seam for the voice lane (P38): pass a loader that returns this coach's pending voice drafts. null = the store could not be read.
export async function countVoiceDrafts(load: (() => Promise<{ createdAt: string }[]>) | undefined, now: number): Promise<number | null> {
  if (!load) return 0;
  try { return (await load()).filter(d => voiceDraftLock(d.createdAt, now) === 'locked').length; } catch { return null; }
}

// FB16-S5 A3: recovery by a 6-digit code in the same email as the link. Additive to the link flow; the email address is the
// registered one the person typed. Phone OTP needs paid SMS and is not built. The code is never logged or echoed.
export function parseRecoveryCode(raw: string): string | null {
  const digits = raw.replace(/[\s-]/g, '');
  return /^[0-9]{6}$/.test(digits) ? digits : null;
}
type OtpClient = { auth: { verifyOtp: (a: { email: string; token: string; type: 'recovery' }) => Promise<{ error?: unknown }> } };
export async function verifyRecoveryCode(client: OtpClient, i: { email: string; code: string }): Promise<{ ok: true } | { ok: false; message: string }> {
  const token = parseRecoveryCode(i.code);
  if (!token) return { ok: false, message: AUTH_COPY.OTP_WRONG };
  try {
    const { error } = await client.auth.verifyOtp({ email: i.email.trim().toLowerCase(), token, type: 'recovery' });
    if (!error) return { ok: true };
    const status = typeof error === 'object' && error !== null && 'status' in error ? Number((error as { status?: unknown }).status) : 0;
    const c = codeOf(error);
    if (status === 429 || c === 'over_request_rate_limit' || c === 'over_email_send_rate_limit') return { ok: false, message: AUTH_COPY.RATE };
    // Wrong, expired, used or unknown-account codes all read the same, so the screen never says who has an account.
    return { ok: false, message: AUTH_COPY.OTP_WRONG };
  } catch { return { ok: false, message: AUTH_COPY.M11 }; }
}
// The 60-second wait between recovery emails applies in production only (founder 16 Dec 2026); unknown environments fail closed.
export function recoveryResendWaitMs(environment: 'development' | 'test' | 'production'): number {
  return environment === 'development' || environment === 'test' ? 0 : RESEND_WAIT_MS;
}
