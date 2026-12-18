// Contract PR ai/contract-signin-wording (founder, 18 Dec 2026; QA Q18 first-screen escalation): plain sign-in wording and the
// support reference behind a "Details" fold. Pure parts only; the screen is covered in tests/component/AuthGate.signinWording.test.tsx.
import { describe, expect, it } from 'vitest';
import { AUTH_COPY, describeSignInFailure, splitReference, showsReference } from '../src/auth/flows';

describe('sign-in wording', () => {
  it('a wrong or unknown account says exactly "Wrong email or password"', () => {
    expect(AUTH_COPY.M8).toBe('Wrong email or password');
    for (const code of ['invalid_credentials', 'invalid_login_credentials', 'user_not_found', 'invalid_grant']) expect(describeSignInFailure(code).message).toBe('Wrong email or password');
  });
  it('a network failure or a 5xx says "We could not reach the server, please try again"', () => {
    expect(AUTH_COPY.M11).toBe('We could not reach the server, please try again');
    expect(describeSignInFailure({ status: 500, code: 'unexpected_failure' }).message).toBe(AUTH_COPY.M11);
    expect(describeSignInFailure('').message).toBe(AUTH_COPY.M11);
  });
  it('the old wording is gone', () => {
    const all = JSON.stringify(AUTH_COPY);
    expect(all).not.toMatch(/Check your email and password|could not finish|Check your connection/);
  });
  it('a plain wrong password never carries a reference; other failures do', () => {
    expect(showsReference(AUTH_COPY.M8)).toBe(false);
    expect(showsReference(AUTH_COPY.M11)).toBe(true);
    expect(showsReference(AUTH_COPY.RATE)).toBe(true);
  });
  it('splitReference separates the message from the support code, and leaves other text alone', () => {
    expect(splitReference('We could not reach the server, please try again Reference: PP-AB12')).toEqual({ message: 'We could not reach the server, please try again', reference: 'PP-AB12' });
    expect(splitReference('Wrong email or password')).toEqual({ message: 'Wrong email or password', reference: '' });
    expect(splitReference('')).toEqual({ message: '', reference: '' });
  });
});
