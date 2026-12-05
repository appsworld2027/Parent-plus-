import { describe, expect, it, vi } from 'vitest';
import { AUTH_COPY, describeSignInFailure, resendState, restoreResendUntil, resendConfirmation, RESEND_WAIT_MS } from '../../../../src/auth/flows';

const T0 = 1_800_000_000_000;
describe('S-02 unconfirmed sign-in and resend limit', () => {
  it('S-02 unconfirmed account shows M9 and the resend control', () => {
    expect(describeSignInFailure('email_not_confirmed')).toEqual({ message: 'Open your confirmation email before signing in.', needsConfirm: true });
  });
  it('S-02 wrong details show M8 only, without resend', () => {
    expect(describeSignInFailure('invalid_credentials')).toEqual({ message: 'Check your email and password, then try again.', needsConfirm: false });
  });
  it('S-02 unknown failure shows M11', () => { expect(describeSignInFailure(undefined).message).toBe(AUTH_COPY.M11); });
  it('S-02 resend is blocked until 60 seconds pass', () => {
    const until = T0 + RESEND_WAIT_MS;
    expect(resendState(until, T0)).toMatchObject({ allowed: false, wait: 60, label: 'Resend confirmation email in 60 s' });
    expect(resendState(until, T0 + 59_000)).toMatchObject({ allowed: false, wait: 1 });
    expect(resendState(until, T0 + 59_001)).toMatchObject({ allowed: false, wait: 1 });
    expect(resendState(until, T0 + 60_000)).toMatchObject({ allowed: true, wait: 0, label: 'Resend confirmation email' });
  });
  it('S-02 a stored wait survives a reload but is capped at 60 s and ignores bad values', () => {
    expect(restoreResendUntil(String(T0 + 30_000), T0)).toBe(T0 + 30_000);
    expect(restoreResendUntil(String(T0 + 9_999_999), T0)).toBe(T0 + RESEND_WAIT_MS);
    for (const bad of [null, '', 'abc', '-5', '0']) expect(restoreResendUntil(bad, T0)).toBe(0);
  });
  it('S-02 resend inside the wait makes no request', async () => {
    const resend = vi.fn(async () => ({ error: null }));
    const r = await resendConfirmation({ auth: { resend } }, { email: 'asha.sample@creative.test', until: T0 + 10_000, now: T0, redirectTo: 'x://a' });
    expect(r).toEqual({ ok: false, message: '', until: T0 + 10_000 }); expect(resend).not.toHaveBeenCalled();
  });
  it('S-02 resend after the wait sends once, shows M17 and restarts the wait', async () => {
    const resend = vi.fn(async () => ({ error: null }));
    const r = await resendConfirmation({ auth: { resend } }, { email: ' Asha.Sample@creative.test ', until: T0, now: T0, redirectTo: 'x://a' });
    expect(r).toEqual({ ok: true, message: AUTH_COPY.M17, until: T0 + RESEND_WAIT_MS });
    expect(resend).toHaveBeenCalledWith({ type: 'signup', email: 'asha.sample@creative.test', options: { emailRedirectTo: 'x://a' } });
  });
  it('S-02 service send limit answers the same neutral M17 and restarts the wait', async () => {
    const resend = vi.fn(async () => ({ error: { code: 'over_email_send_rate_limit' } }));
    const r = await resendConfirmation({ auth: { resend } }, { email: 'asha.sample@creative.test', until: 0, now: T0, redirectTo: 'x://a' });
    expect(r).toEqual({ ok: true, message: AUTH_COPY.M17, until: T0 + RESEND_WAIT_MS });
  });
  it('S-02 offline resend shows M11 and does not start the wait', async () => {
    const resend = vi.fn(async () => { throw new Error('offline'); });
    const r = await resendConfirmation({ auth: { resend } }, { email: 'asha.sample@creative.test', until: 0, now: T0, redirectTo: 'x://a' });
    expect(r).toEqual({ ok: false, message: AUTH_COPY.M11, until: 0 });
  });
  it('S-02 a link opened on another device does not sign in and gives the exact guidance', () => {
    expect(AUTH_COPY.LINK_OTHER_DEVICE).toBe('We could not sign you in from this link. Try signing in. If your email is not confirmed yet, request a new link.');
  });
});
