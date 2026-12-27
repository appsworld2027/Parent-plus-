// FB16 S5 A1 (AI-drafted, not separately approved): Google sign-in and sign-up behind a flag, fake provider in tests.
// Apple sign-in is not built (paid Apple Developer account, no-budget directive). No client id or secret lives in the repo.
import { describe, expect, it, vi } from 'vitest';
import publicClient from '../config/public-client.json';
import { googleAuthEnabled, googleSimulated, simulateGoogleSignIn, startGoogleSignIn, GOOGLE_FAILED } from '../src/auth/googleAuth';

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

describe('what the app is set to', () => {
  // Chrome marked our address as dangerous on 24 Dec 2026. A Google button that is not Google's, beside a password, is what a fake sign-in page has: never on an address people open.
  it('shows Google only when it is Google: true or false, never the simulation', () => { expect(typeof (publicClient as { googleAuth?: unknown }).googleAuth).toBe('boolean'); });
});

describe('the simulation (founder, 24 Dec 2026)', () => {
  const dev = 'https://dev.example.co';
  it('stands only where it was asked for, on the development project; the real connection or "off" always wins', () => {
    expect(googleSimulated(undefined, 'simulated', dev, dev)).toBe(true); expect(googleSimulated('simulated', false, 'https://other.example.co', dev)).toBe(true);
    expect(googleSimulated(undefined, 'simulated', 'https://other.example.co', dev)).toBe(false); expect(googleSimulated(undefined, 'simulated', undefined, dev)).toBe(false);
    for (const flag of ['on', 'off']) expect(googleSimulated(flag, 'simulated', dev, dev)).toBe(false);
    for (const set of [true, false, undefined]) expect(googleSimulated(undefined, set, dev, dev)).toBe(false);
  });
  it('makes a new practice account each time, marked as simulated, and asks Google nothing', async () => {
    const signUp = vi.fn(async (_: { email: string; password: string; options: unknown }) => ({ data: { session: {} }, error: null })), client = { auth: { signUp, signInWithOAuth: vi.fn() } };
    expect(await simulateGoogleSignIn(client)).toEqual({ ok: true }); await simulateGoogleSignIn(client);
    const [a, b] = signUp.mock.calls.map(c => c[0]); expect(a.email).toMatch(/^google-practice-[0-9a-f]{16}@example\.test$/); expect(a.password.length).toBeGreaterThan(48);
    expect(a.email).not.toBe(b.email); expect(a.password).not.toBe(b.password); expect(a.options).toEqual({ data: { google_simulated: true } }); expect(client.auth.signInWithOAuth).not.toHaveBeenCalled();
  });
  it('a refusal, an account without a session, or a lost line says one neutral thing', async () => {
    for (const signUp of [async () => ({ data: null, error: { code: 'secret_detail' } }), async () => ({ data: { session: null }, error: null }), async () => { throw new Error('offline'); }]) expect(await simulateGoogleSignIn({ auth: { signUp } } as never)).toEqual({ ok: false, message: GOOGLE_FAILED });
  });
});
