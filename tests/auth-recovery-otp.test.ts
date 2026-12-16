// FB16-S5 A3 (AI-drafted, not separately approved): password recovery by a 6-digit code sent to the registered EMAIL.
// Additive to the link flow. Phone OTP is not built (paid SMS). The code is never logged or returned in a message.
import { describe, expect, it, vi } from 'vitest';
import { AUTH_COPY, parseRecoveryCode, recoveryResendWaitMs, verifyRecoveryCode } from '../src/auth/flows';

describe('parseRecoveryCode (S5-A3-02)', () => {
  it('accepts exactly 6 digits, ignoring spaces and dashes people type', () => {
    expect(parseRecoveryCode('123456')).toBe('123456');
    expect(parseRecoveryCode(' 123 456 ')).toBe('123456');
    expect(parseRecoveryCode('123-456')).toBe('123456');
  });
  it('refuses anything else', () => {
    for (const bad of ['', '12345', '1234567', 'abcdef', '12 34 5x', '١٢٣٤٥٦']) expect(parseRecoveryCode(bad)).toBeNull();
  });
});

describe('verifyRecoveryCode (S5-A3-02, S5-A3-03)', () => {
  const client = (result: unknown) => ({ auth: { verifyOtp: vi.fn(async () => result) } });
  it('asks the login service to verify a recovery code for the typed email', async () => {
    const c = client({ data: {}, error: null });
    const r = await verifyRecoveryCode(c as never, { email: '  Meera@Example.test ', code: '123 456' });
    expect(r).toEqual({ ok: true });
    expect(c.auth.verifyOtp).toHaveBeenCalledWith({ email: 'meera@example.test', token: '123456', type: 'recovery' });
  });
  it('a malformed code never reaches the service', async () => {
    const c = client({ error: null });
    const r = await verifyRecoveryCode(c as never, { email: 'a@b.test', code: '12' });
    expect(r.ok).toBe(false);
    expect(c.auth.verifyOtp).not.toHaveBeenCalled();
  });
  it('a refused code gives one neutral message that does not say whether the email has an account', async () => {
    const r = await verifyRecoveryCode(client({ error: { code: 'otp_expired', status: 403 } }) as never, { email: 'a@b.test', code: '123456' });
    expect(r).toEqual({ ok: false, message: AUTH_COPY.OTP_WRONG });
    const unknown = await verifyRecoveryCode(client({ error: { code: 'user_not_found', status: 400 } }) as never, { email: 'a@b.test', code: '123456' });
    expect(unknown).toEqual(r);
  });
  it('a rate limit says wait; a network failure says try again; neither throws (fail closed)', async () => {
    expect(await verifyRecoveryCode(client({ error: { status: 429 } }) as never, { email: 'a@b.test', code: '123456' })).toEqual({ ok: false, message: AUTH_COPY.RATE });
    const c = { auth: { verifyOtp: vi.fn(async () => { throw new Error('offline'); }) } };
    expect(await verifyRecoveryCode(c as never, { email: 'a@b.test', code: '123456' })).toEqual({ ok: false, message: AUTH_COPY.M11 });
  });
  it('the code never appears in any returned message', async () => {
    const r = await verifyRecoveryCode(client({ error: { code: 'otp_expired' } }) as never, { email: 'a@b.test', code: '987654' });
    expect(JSON.stringify(r)).not.toContain('987654');
  });
});

describe('recoveryResendWaitMs (S5-A3-04: limit applies in production only)', () => {
  it('60 seconds in production, none in development or test, fail closed to the limit when unknown', () => {
    expect(recoveryResendWaitMs('production')).toBe(60_000);
    expect(recoveryResendWaitMs('development')).toBe(0);
    expect(recoveryResendWaitMs('test')).toBe(0);
    expect(recoveryResendWaitMs(undefined as never)).toBe(60_000);
  });
});
