import { shipped } from '../library';
import publicClient from '../../config/public-client.json';
import { appConfig } from '../config';

// FB16 S5 A1: Google sign-in and sign-up. Apple sign-in is NOT built (paid Apple Developer account, no-budget directive).
// THREE STATES, one switch (founder, 24 Dec 2026: "keep it simulator with endpoints ready for Google APIs"): `googleAuth` in config/public-client.json.
//   "simulated": the button carries V6's SIMULATED tag. A tap asks Google nothing; it opens a practice account and goes on to Your profile, as V6 does.
//   true:        the real thing, nothing else to build: startGoogleSignIn below, and the return address /auth/callback that the app already answers.
//   false:       no button. How to switch: docs/engineering/AUTH_GOOGLE.md
// The button shows only when the flag allows it, so testers are never blocked: EXPO_PUBLIC_GOOGLE_AUTH=off hides it,
// =on shows it, and when unset it follows `googleAuth` in config/public-client.json (false until the Google client is
// entered in Supabase Auth). No client id or secret is ever stored in this repository.
export const GOOGLE_FAILED = shipped('auth.google-not-available');
export function googleAuthEnabled(flag: string | undefined, configured: boolean | undefined): boolean {
  if (flag === 'off') return false;
  if (flag === 'on') return true;
  return configured === true;
}
const setting = (publicClient as { googleAuth?: boolean | string }).googleAuth;
export const isGoogleAuthOn = () => googleAuthEnabled(process.env.EXPO_PUBLIC_GOOGLE_AUTH, setting === true);
const secret = (bytes: number) => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(bytes)), b => b.toString(16).padStart(2, '0')).join('');
/** Asked for in the build, or only for the development project this file names: an app that is pointed at any other project never pretends. */
export const googleSimulated = (flag: string | undefined, configured: unknown, url: string | undefined, developmentUrl: string): boolean => flag === 'simulated' || (flag !== 'on' && flag !== 'off' && configured === 'simulated' && !!url && url === developmentUrl);
export const isGoogleSimulated = () => googleSimulated(process.env.EXPO_PUBLIC_GOOGLE_AUTH, setting, appConfig.url, publicClient.supabaseUrl);
/** This account came from the simulation: signing out ends it for good, so every door out asks first. */
export const isPractice = (session: unknown): boolean => (session as { user?: { user_metadata?: { google_simulated?: unknown } } } | null | undefined)?.user?.user_metadata?.google_simulated === true;
type SignUp = { auth: { signUp: (a: { email: string; password: string; options: { data: { google_simulated: true } } }) => Promise<{ data?: { session?: unknown } | null; error?: unknown }> } };
/** A practice account nobody can sign in to again: a made-up address, and a password that is made here, sent once and kept nowhere. No Google account, name or address is used or asked for. */
export async function simulateGoogleSignIn(client: SignUp): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const { data, error } = await client.auth.signUp({ email: `google-practice-${secret(8)}@example.test`, password: `Gp1!${secret(24)}`, options: { data: { google_simulated: true } } });
    return !error && data?.session ? { ok: true } : { ok: false, message: GOOGLE_FAILED };
  } catch { return { ok: false, message: GOOGLE_FAILED }; }
}
type OAuthClient = { auth: { signInWithOAuth: (a: { provider: 'google'; options: { redirectTo: string; skipBrowserRedirect: boolean } }) => Promise<{ data?: { url?: string | null }; error?: unknown }> } };
export async function startGoogleSignIn(client: OAuthClient, i: { redirectTo: string; open: (url: string) => Promise<void> }): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: i.redirectTo, skipBrowserRedirect: true } });
    const url = data?.url;
    // Fail closed: only a secure address from the login service is ever opened. The one-time code returns through the app's
    // existing sign-in link handler, which exchanges it (PKCE).
    if (error || typeof url !== 'string' || !url.startsWith('https://')) return { ok: false, message: GOOGLE_FAILED };
    await i.open(url);
    return { ok: true };
  } catch { return { ok: false, message: GOOGLE_FAILED }; }
}
