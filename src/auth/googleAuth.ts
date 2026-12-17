import publicClient from '../../config/public-client.json';

// FB16 S5 A1: Google sign-in and sign-up. Apple sign-in is NOT built (paid Apple Developer account, no-budget directive).
// The button shows only when the flag allows it, so testers are never blocked: EXPO_PUBLIC_GOOGLE_AUTH=off hides it,
// =on shows it, and when unset it follows `googleAuth` in config/public-client.json (false until the Google client is
// entered in Supabase Auth). No client id or secret is ever stored in this repository.
export const GOOGLE_FAILED = 'Google sign-in is not available right now. Use your email and password instead.';
export function googleAuthEnabled(flag: string | undefined, configured: boolean | undefined): boolean {
  if (flag === 'off') return false;
  if (flag === 'on') return true;
  return configured === true;
}
export const isGoogleAuthOn = () => googleAuthEnabled(process.env.EXPO_PUBLIC_GOOGLE_AUTH, (publicClient as { googleAuth?: boolean }).googleAuth);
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
