// QA-DEF-2802 (wording part, P107): when Supabase's hosted rate limit refuses a request it answers HTTP 429, sometimes
// with no error code or one this app does not list. The person must see the plain RATE text, not "could not finish" (M11)
// or a wrong-password message. The limit itself is a dashboard setting (founder list), not code.
import { describe, expect, it } from 'vitest';
import { AUTH_COPY, describeSignInFailure } from '../src/auth/flows';
describe('describeSignInFailure and rate limits', () => {
  it('a 429 without a known code shows RATE', () => {
    expect(describeSignInFailure({ status: 429, code: '', message: 'Request rate limit reached' }).message).toBe(AUTH_COPY.RATE);
    expect(describeSignInFailure({ status: 429 }).message).toBe(AUTH_COPY.RATE);
  });
  it('known rate codes still show RATE, as a string or inside an error', () => {
    expect(describeSignInFailure('over_request_rate_limit').message).toBe(AUTH_COPY.RATE);
    expect(describeSignInFailure({ code: 'over_email_send_rate_limit', status: 429 }).message).toBe(AUTH_COPY.RATE);
  });
  it('other errors are unchanged', () => {
    expect(describeSignInFailure({ code: 'invalid_credentials', status: 400 }).message).toBe(AUTH_COPY.M8);
    expect(describeSignInFailure('invalid_credentials').message).toBe(AUTH_COPY.M8);
    expect(describeSignInFailure({ status: 500 }).message).toBe(AUTH_COPY.M11);
  });
});
// QA-DEF-3804 (P107; P28 review C9): a refused recovery request never reveals whether the account exists. Supabase throttles
// recovery only for existing accounts, so a 429 would leak it: every service answer shows the neutral M12 plus the support
// path. Only a request that got no answer at all (offline) says M11, which reveals nothing about the account.
import { recoverFailureText } from '../src/auth/flows';
describe('recoverFailureText', () => {
  it('a rate-limited recovery request shows the neutral M12, never RATE, and the support path', () => {
    for (const e of [{ status: 429, code: 'over_email_send_rate_limit' }, { status: 429 }, 'over_request_rate_limit']) {
      const t = recoverFailureText(e);
      expect(t.startsWith(AUTH_COPY.M12)).toBe(true); expect(t).not.toContain(AUTH_COPY.RATE); expect(t).toContain(AUTH_COPY.SUPPORT);
    }
  });
  it('any other service answer is M12 too; a request with no answer is M11; both add the support path', () => {
    expect(recoverFailureText({ status: 500 }).startsWith(AUTH_COPY.M12)).toBe(true);
    expect(recoverFailureText({ status: 400, code: 'user_not_found' }).startsWith(AUTH_COPY.M12)).toBe(true);
    const offline = recoverFailureText(new TypeError('Failed to fetch'));
    expect(offline.startsWith(AUTH_COPY.M11)).toBe(true); expect(offline).toContain(AUTH_COPY.SUPPORT);
  });
  it('never says whether the account exists', () => {
    expect(recoverFailureText({ status: 400, code: 'user_not_found' })).not.toMatch(/not found|no account|does not exist|too many/i);
  });
});
