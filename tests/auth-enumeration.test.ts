// QA-DEF-1909 / 2110 / 2801 (P101): sign-up and password recovery never reveal whether an account exists,
// and never blame the connection for a service refusal. C9: neutral M7 / M12 for account-shaped refusals.
import { describe, expect, it } from 'vitest';
import { AUTH_COPY, createAccount, recoverOutcome } from '../src/auth/flows';
const signUp = (error: unknown) => ({ auth: { signUp: async () => ({ error }) } });
const input = { email: 'Meera@Creative.test', password: 'a long enough fictional password', confirm: 'a long enough fictional password', redirectTo: 'https://example.test/' };
describe('sign-up with an address that already has an account', () => {
  for (const error of [{ code: 'user_already_exists', status: 422 }, { code: 'email_exists', status: 422 }, { status: 422, message: 'User already registered' }])
    it(`answers with the same neutral M7 as a new address (${JSON.stringify(error)})`, async () => {
      expect(await createAccount(signUp(error) as never, input)).toEqual({ ok: true, message: AUTH_COPY.M7 });
      expect(await createAccount(signUp(null) as never, input)).toEqual({ ok: true, message: AUTH_COPY.M7 });
    });
  it('a weak password or rate limit still gets its own message; a thrown network error gets M11', async () => {
    expect(await createAccount(signUp({ code: 'weak_password' }) as never, input)).toEqual({ ok: false, message: AUTH_COPY.M5 });
    expect(await createAccount(signUp({ code: 'over_email_send_rate_limit' }) as never, input)).toEqual({ ok: false, message: AUTH_COPY.RATE });
    expect(await createAccount({ auth: { signUp: async () => { throw new Error('offline'); } } } as never, input)).toEqual({ ok: false, message: AUTH_COPY.M11 });
  });
});
describe('recoverOutcome', () => {
  it('any account-shaped refusal reads as the neutral M12, exactly like success', () => {
    for (const code of ['', null, 'email_address_invalid', 'user_not_found', 'validation_failed'])
      expect(recoverOutcome(code === '' ? null : { code, status: 400 })).toEqual({ ok: true, message: AUTH_COPY.M12 });
  });
  it('a rate limit says so; a network failure without a service code says check the connection', () => {
    // P28 review C9 (QA-DEF-3804): recovery is throttled only for existing accounts, so a rate limit reads exactly like success.
    expect(recoverOutcome({ code: 'over_email_send_rate_limit', status: 429 })).toEqual({ ok: true, message: AUTH_COPY.M12 });
    expect(recoverOutcome({ status: 429 })).toEqual({ ok: true, message: AUTH_COPY.M12 });
    expect(recoverOutcome({ name: 'AuthRetryableFetchError', status: 0 })).toEqual({ ok: false, message: AUTH_COPY.M11 });
  });
});
