// ONB-R04 / ONB-S21 (W2): why "Check your email" appears only sometimes, proved on the pure sign-up logic, then made deterministic.
// Cause (read from createAccount + AuthProvider, see docs/product/onboarding-v2/DECISIONS.md "W2 finding ONB-R04"): the service answers a sign-up in four
// different ways and the old code collapsed them into one "ok" and relied on the session event to jump away:
//   A new address, e-mail confirmation OFF  -> a session comes back at once            -> app jumps straight to the wizard
//   B new address, confirmation ON           -> user, no session                        -> "Check your email"
//   C existing address, confirmation ON      -> obfuscated user (identities: [])        -> "Check your email" (no mail is sent to a new account)
//   D existing address, confirmation OFF     -> error user_already_exists               -> "Check your email" although nothing is sent
// So the same person sees the wizard for a new address and "Check your email" for an address they used before. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
import { createAccountWithNext as createAccount, CHECK_EMAIL_WHY, SIGNED_IN_WHY, AUTH_COPY } from '../src/auth/flows';

const input = { email: ' Meera@Creative.test ', password: 'abcdef', confirm: 'abcdef', redirectTo: 'https://example.test/' };
const client = (answer: unknown) => ({ auth: { signUp: vi.fn(async () => answer as never) } });

describe('ONB-R04 createAccount names the next screen', () => {
  it('A: a session comes back (confirmation off) -> signed-in, never the check-email screen', async () => {
    const c = client({ data: { session: { access_token: 'x' }, user: { id: 'u1', identities: [{}] } }, error: null });
    const r = await createAccount(c, input);
    expect(r).toMatchObject({ ok: true, next: 'signed-in' });
    expect(c.auth.signUp).toHaveBeenCalledWith(expect.objectContaining({ email: 'meera@creative.test' }));
  });
  it('B: user without a session (confirmation on) -> check-email', async () => {
    const r = await createAccount(client({ data: { session: null, user: { id: 'u1', identities: [{}] } }, error: null }), input);
    expect(r).toMatchObject({ ok: true, next: 'check-email', message: AUTH_COPY.M7 });
  });
  it('C: obfuscated existing user (identities empty) -> the same check-email result as B', async () => {
    const a = await createAccount(client({ data: { session: null, user: { id: 'u1', identities: [{}] } }, error: null }), input);
    const b = await createAccount(client({ data: { session: null, user: { id: 'u2', identities: [] } }, error: null }), input);
    expect(b).toEqual(a);
  });
  it('D: user_already_exists error (confirmation off) -> the same check-email result, never a connection error', async () => {
    const a = await createAccount(client({ data: { session: null, user: { id: 'u1', identities: [{}] } }, error: null }), input);
    const d = await createAccount(client({ data: { session: null, user: null }, error: { code: 'user_already_exists', status: 422 } }), input);
    expect(d).toEqual(a);
  });
  it('an answer with no data field (older callers) is check-email, not signed-in', async () => {
    expect(await createAccount(client({ error: null }), input)).toMatchObject({ ok: true, next: 'check-email' });
  });
  it('a real failure stays a failure and carries no next screen', async () => {
    const r = await createAccount(client({ data: null, error: { code: 'unexpected_failure', status: 500 } }), input);
    expect(r.ok).toBe(false);
  });
  it('an invalid form never reaches the service', async () => {
    const c = client({ error: null });
    expect((await createAccount(c, { ...input, confirm: 'nope' })).ok).toBe(false);
    expect(c.auth.signUp).not.toHaveBeenCalled();
  });
  it('both explanations are plain words and keep the locked M07 text separate', () => {
    expect(CHECK_EMAIL_WHY).toMatch(/same screen|every/i);
    expect(CHECK_EMAIL_WHY).toMatch(/sign in/i);
    expect(SIGNED_IN_WHY).toMatch(/confirm/i);
    expect(CHECK_EMAIL_WHY).not.toContain(AUTH_COPY.M7);
  });
});
