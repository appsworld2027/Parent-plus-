import { describe, expect, it, vi } from 'vitest';
import { validateAuth } from '../../../../src/auth/rules';
import { createAccount, AUTH_COPY } from '../../../../src/auth/flows';

const EMAIL = 'meera.sample@creative.test';
const GOOD = 'Tulip-lantern-orbit';
const client = (signUp: ReturnType<typeof vi.fn>) => ({ auth: { signUp: signUp as never } });

describe('S-01 sign-up password rules (v4 copy)', () => {
  // Founder 16 Dec 2026 (FB16-A1): the minimum moved from 15 to 6 characters.
  it('S-01 refuses 5 characters with M3 and exact wording', () => {
    expect(validateAuth('signup', EMAIL, 'abcde', 'abcde')).toBe('Choose a password with at least 6 characters.');
  });
  it('S-01 accepts exactly 6 characters', () => { expect(validateAuth('signup', EMAIL, 'abcdef', 'abcdef')).toBeNull(); });
  it('S-01 counts characters not code units (6 emoji pass the length rule)', () => {
    const p = '🌷'.repeat(6); expect(validateAuth('signup', EMAIL, p, p)).toBeNull();
  });
  // Leaked or common passwords are refused by the login service (weak_password, locked acceptance SU-10): the client does not pre-judge them.
  it('S-01 client does not pre-reject a common password; the service decides (SU-10)', () => {
    expect(validateAuth('signup', EMAIL, 'my-password-is-long', 'my-password-is-long')).toBeNull();
  });
  it('S-01 orders M3 before M4', () => {
    // FB16-D2: a short AND mismatched pair still reports M3 first.
    expect(validateAuth('signup', EMAIL, 'abc', 'abd')).toBe(AUTH_COPY.M3);
    expect(validateAuth('signup', EMAIL, GOOD, 'Tulip-lantern-orbiX')).toBe('The passwords do not match.');
  });
  it('S-01 refuses invalid email (M1) and empty password (M2)', () => {
    expect(validateAuth('signup', 'nope', GOOD, GOOD)).toBe('Enter a valid email address.');
    expect(validateAuth('signup', EMAIL, '', '')).toBe('Enter your password.');
  });
});

describe('S-01 createAccount creates nothing on refusal', () => {
  it('S-01 weak password: no service call, M3 returned', async () => {
    const signUp = vi.fn(async () => ({ error: null }));
    const r = await createAccount(client(signUp), { email: EMAIL, password: 'short', confirm: 'short', redirectTo: 'x://auth' });
    expect(r).toEqual({ ok: false, message: AUTH_COPY.M3 }); expect(signUp).not.toHaveBeenCalled();
  });
  it('S-01 service weak_password maps to M5 and the password is never echoed', async () => {
    const signUp = vi.fn(async () => ({ error: { code: 'weak_password', message: 'leaked ' + GOOD } }));
    const r = await createAccount(client(signUp), { email: EMAIL, password: GOOD, confirm: GOOD, redirectTo: 'x://auth' });
    expect(r).toEqual({ ok: false, message: AUTH_COPY.M5 }); expect(JSON.stringify(r)).not.toContain(GOOD);
  });
  it('S-01 offline gives M11 and keeps the form usable', async () => {
    const signUp = vi.fn(async () => { throw new Error('network'); });
    const r = await createAccount(client(signUp), { email: EMAIL, password: GOOD, confirm: GOOD, redirectTo: 'x://auth' });
    expect(r).toEqual({ ok: false, message: AUTH_COPY.M11 });
  });
  it('S-01 valid input makes exactly one request with the cleaned email and shows M7', async () => {
    const signUp = vi.fn(async () => ({ error: null }));
    const r = await createAccount(client(signUp), { email: '  Meera.Sample@Creative.TEST ', password: GOOD, confirm: GOOD, redirectTo: 'x://auth' });
    expect(r).toEqual({ ok: true, message: AUTH_COPY.M7 });
    expect(signUp).toHaveBeenCalledTimes(1);
    expect(signUp).toHaveBeenCalledWith({ email: EMAIL, password: GOOD, options: { emailRedirectTo: 'x://auth' } });
  });
});
