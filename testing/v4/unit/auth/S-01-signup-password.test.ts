import { describe, expect, it, vi } from 'vitest';
import { validateAuth } from '../../../../src/auth/rules';
import { createAccount, AUTH_COPY } from '../../../../src/auth/flows';

const EMAIL = 'meera.sample@creative.test';
const GOOD = 'Tulip-lantern-orbit';
const client = (signUp: ReturnType<typeof vi.fn>) => ({ auth: { signUp: signUp as never } });

describe('S-01 sign-up password rules (v4 copy)', () => {
  it('S-01 refuses 14 characters with M3 and exact wording', () => {
    expect(validateAuth('signup', EMAIL, 'short-pass-14c', 'short-pass-14c')).toBe('Choose a password with at least 15 characters. A few unrelated words work well.');
  });
  it('S-01 accepts exactly 15 characters', () => { expect(validateAuth('signup', EMAIL, 'abcdefghijklmno', 'abcdefghijklmno')).toBeNull(); });
  it('S-01 counts characters not code units (15 emoji pass the length rule)', () => {
    const p = '🌷'.repeat(15); expect(validateAuth('signup', EMAIL, p, p)).toBeNull();
  });
  it.each(['my-password-is-long', 'QWERTY-qwerty-qwerty', 'x123456-xxxxxxxxxx'])('S-01 refuses leaked-style password %s with M5', p => {
    expect(validateAuth('signup', EMAIL, p, p)).toBe('This password is too easy to guess or has appeared in a data leak. Choose a different one.');
  });
  it('S-01 orders M3 before M5 before M4', () => {
    expect(validateAuth('signup', EMAIL, 'password', 'password')).toBe(AUTH_COPY.M3);
    expect(validateAuth('signup', EMAIL, 'my-password-is-long', 'other')).toBe(AUTH_COPY.M5);
    expect(validateAuth('signup', EMAIL, GOOD, 'Tulip-lantern-orbiX')).toBe('The passwords do not match.');
  });
  it('S-01 refuses invalid email (M1) and empty password (M2)', () => {
    expect(validateAuth('signup', 'nope', GOOD, GOOD)).toBe('Enter a valid email address.');
    expect(validateAuth('signup', EMAIL, '', '')).toBe('Enter your password.');
  });
  it('S-01 the same leaked rule applies when changing a password', () => {
    expect(validateAuth('updatePassword', '', 'my-password-is-long', 'my-password-is-long')).toBe(AUTH_COPY.M5);
  });
});

describe('S-01 createAccount creates nothing on refusal', () => {
  it('S-01 weak password: no service call, M3 returned', async () => {
    const signUp = vi.fn(async () => ({ error: null }));
    const r = await createAccount(client(signUp), { email: EMAIL, password: 'short', confirm: 'short', redirectTo: 'x://auth' });
    expect(r).toEqual({ ok: false, message: AUTH_COPY.M3 }); expect(signUp).not.toHaveBeenCalled();
  });
  it('S-01 leaked password: no service call, M5 returned', async () => {
    const signUp = vi.fn(async () => ({ error: null }));
    const r = await createAccount(client(signUp), { email: EMAIL, password: 'my-password-is-long', confirm: 'my-password-is-long', redirectTo: 'x://auth' });
    expect(r).toEqual({ ok: false, message: AUTH_COPY.M5 }); expect(signUp).not.toHaveBeenCalled();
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
