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
