// FB16 S5 A1 (AI-drafted, not separately approved): Google sign-in and sign-up behind a flag, fake provider in tests.
// Apple sign-in is not built (paid Apple Developer account, no-budget directive). No client id or secret lives in the repo.
import { describe, expect, it, vi } from 'vitest';
import { googleAuthEnabled, startGoogleSignIn, GOOGLE_FAILED } from '../src/auth/googleAuth';

describe('googleAuthEnabled (S5-A1-01)', () => {
  it('off wins; on shows the button; unset follows whether the Google client is configured', () => {
    expect(googleAuthEnabled('off', true)).toBe(false);
    expect(googleAuthEnabled('on', false)).toBe(true);
    expect(googleAuthEnabled(undefined, true)).toBe(true);
    expect(googleAuthEnabled(undefined, false)).toBe(false);
    expect(googleAuthEnabled(undefined, undefined)).toBe(false);
    expect(googleAuthEnabled('maybe', true)).toBe(true);
  });
});

describe('startGoogleSignIn (S5-A1-02, S5-A1-03)', () => {
  const client = (result: unknown) => ({ auth: { signInWithOAuth: vi.fn(async () => result) } });
  it('asks the login service for a Google sign-in with the app redirect and opens the returned https address', async () => {
    const c = client({ data: { url: 'https://accounts.google.com/o/oauth2/v2/auth?x=1' }, error: null });
    const open = vi.fn(async () => {});
    expect(await startGoogleSignIn(c as never, { redirectTo: 'parentplus-coach://auth/callback', open })).toEqual({ ok: true });
    expect(c.auth.signInWithOAuth).toHaveBeenCalledWith({ provider: 'google', options: { redirectTo: 'parentplus-coach://auth/callback', skipBrowserRedirect: true } });
    expect(open).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/v2/auth?x=1');
  });
  it('a provider error, a missing or non-https address, or a thrown error stays signed out with one neutral message', async () => {
    for (const result of [{ data: {}, error: { code: 'provider_disabled', status: 400 } }, { data: { url: null }, error: null }, { data: { url: 'javascript:alert(1)' }, error: null }, { data: { url: 'http://insecure.example/' }, error: null }]) {
      const open = vi.fn(async () => {});
      expect(await startGoogleSignIn(client(result) as never, { redirectTo: 'x://y', open })).toEqual({ ok: false, message: GOOGLE_FAILED });
      expect(open).not.toHaveBeenCalled();
    }
    const thrown = { auth: { signInWithOAuth: vi.fn(async () => { throw new Error('offline'); }) } };
    expect(await startGoogleSignIn(thrown as never, { redirectTo: 'x://y', open: async () => {} })).toEqual({ ok: false, message: GOOGLE_FAILED });
  });
  it('the message never reveals provider detail', async () => {
    const r = await startGoogleSignIn(client({ data: {}, error: { code: 'secret_provider_detail' } }) as never, { redirectTo: 'x://y', open: async () => {} });
    expect(JSON.stringify(r)).not.toContain('secret_provider_detail');
  });
});
