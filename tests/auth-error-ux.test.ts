// P245: unknown-account codes are a wrong-credentials message, never "check your connection"; sign-up retries once on a dropped request.
import { describe, expect, it, vi } from 'vitest';
import { AUTH_COPY, createAccount, describeSignInFailure } from '../src/auth/flows';
describe('describeSignInFailure (P245)', () => {
  for (const code of ['invalid_credentials', 'invalid_login_credentials', 'user_not_found', 'invalid_grant']) it(`${code} is M8`, () => expect(describeSignInFailure(code).message).toBe(AUTH_COPY.M8));
  it('a service 500 or an unlisted code stays M11', () => {
    expect(describeSignInFailure({ status: 500, code: 'unexpected_failure' }).message).toBe(AUTH_COPY.M11);
    expect(describeSignInFailure('').message).toBe(AUTH_COPY.M11);
  });
});
describe('createAccount retry (P245)', () => {
  const input = { email: 'a@b.co', password: 'a long enough fictional password', confirm: 'a long enough fictional password', redirectTo: 'https://example.test/' };
  it('retries once after a dropped request and succeeds', async () => {
    const signUp = vi.fn().mockResolvedValueOnce({ error: { message: 'TypeError: Failed to fetch', code: '' } }).mockResolvedValueOnce({ error: null });
    expect((await createAccount({ auth: { signUp } }, input, async () => {})).ok).toBe(true);
    expect(signUp).toHaveBeenCalledTimes(2);
  });
  it('does not retry a service refusal', async () => {
    const signUp = vi.fn().mockResolvedValue({ error: { code: 'over_request_rate_limit', status: 429 } });
    expect((await createAccount({ auth: { signUp } }, input, async () => {})).ok).toBe(false);
    expect(signUp).toHaveBeenCalledTimes(1);
  });
});
