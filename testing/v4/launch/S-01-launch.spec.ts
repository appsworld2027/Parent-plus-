// S-01 LAUNCH-ONLY spec (launch: re-enable). Sign-up stays easy until launch: no local banned-word password rule (founder decision, AGENTS.md section 8 '5 Dec 2026 (evening)', DEBT-21).
// T25 and T26 are moved here verbatim from testing/v4/e2e/S-01-browser.spec.ts (bodies unchanged except blockedTest(P28,...) to test(...)); run with `npm run check:v4-launch`.
// Sources: prototype v4 `M`, `badPw`, `A.signupdo`; 05-scenarios.md S-01. Fictional data; fixture backend (e2e/support/backend.ts) records auth paths in __coachFixture.calls.
import { expect, test } from '@playwright/test';
import { backend } from '../../../e2e/support/backend';

const M3 = 'Choose a password with at least 15 characters. A few unrelated words work well.';
const M4 = 'The passwords do not match.';
const M5 = 'This password is too easy to guess or has appeared in a data leak. Choose a different one.';
const M7 = 'If this email can be registered, a confirmation message will arrive.';
const M11 = 'This request could not finish. Check your connection and try again.';
const EMAIL = 'meera.sample@creative.test';
const GOOD = 'Tulip-lantern-orbit';

type Stub = 'weak' | 'offline';
async function openSignup(page: import('@playwright/test').Page, stub?: Stub) {
  await backend(page);
  if (stub) await page.addInitScript(mode => {
    const original = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (new URL(raw, window.location.origin).pathname.endsWith('/signup')) {
        (window as any).__signupRequests = ((window as any).__signupRequests ?? 0) + 1;
        if (mode === 'offline') throw new TypeError('Failed to fetch');
        return new Response(JSON.stringify({ code: 'weak_password', error_code: 'weak_password', msg: 'Password is known to be weak and easy to guess' }), { status: 422, headers: { 'Content-Type': 'application/json' } });
      }
      return original(input, init);
    };
  }, stub);
  await page.goto('/');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
}
async function fill(page: import('@playwright/test').Page, email: string, pw: string, confirm = pw) {
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(pw);
  await page.getByLabel('Confirm password', { exact: true }).fill(confirm);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
}
const signupCalls = (page: import('@playwright/test').Page) => page.evaluate(() => (window as any).__coachFixture.calls.filter((c: string) => c.endsWith('/signup')).length);

for (const pwd of ['my-password-is-long', 'abc123456abcdefg', 'QWERTY-xyz-lantern']) {
  test(`S-01 T25 a 15+ character password containing a banned word (${pwd}) shows M5 locally with zero requests`, async ({ page }) => {
    await openSignup(page);
    await fill(page, EMAIL, pwd);
    await expect(page.getByRole('alert')).toContainText(M5);
    await expect(page.getByRole('alert')).not.toContainText(M3);
    expect(await signupCalls(page)).toBe(0);
    await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toHaveCount(0);
  });
}

test('S-01 T26 order: a banned-word password with a mismatched confirmation reports M5 before M4', async ({ page }) => {
  await openSignup(page);
  await fill(page, EMAIL, 'my-password-is-long', 'my-password-is-lonX');
  await expect(page.getByRole('alert')).toContainText(M5);
  await expect(page.getByRole('alert')).not.toContainText(M4);
  expect(await signupCalls(page)).toBe(0);
});

