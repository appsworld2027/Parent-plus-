// S-01 browser leg (CP-A1, v4 view `signup`): weak or leaked password refused with the exact M3/M5/M4/M11 copy; refusals create nothing.
// Sources: prototype v4 `M`, `badPw`, `A.signupdo`; 05-scenarios.md S-01. Fictional data; fixture backend (e2e/support/backend.ts) records auth paths in __coachFixture.calls.
import { expect, test } from '@playwright/test';
import { backend } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';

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

test('S-01 T20 a 14-character password shows M3 and makes zero sign-up requests', async ({ page }) => {
  await openSignup(page);
  await fill(page, EMAIL, 'short-pass-14c');
  await expect(page.getByRole('alert')).toContainText(M3);
  expect(await signupCalls(page)).toBe(0);
  await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Email address' })).toHaveValue(EMAIL);
});

test('S-01 T21 a password the service reports as leaked (weak_password) shows M5, keeps the email and creates no account', async ({ page }) => {
  await openSignup(page, 'weak');
  await fill(page, EMAIL, 'my-password-is-long');
  await expect(page.getByRole('alert')).toContainText(M5);
  expect(await page.evaluate(() => (window as any).__signupRequests)).toBe(1);
  expect(await signupCalls(page)).toBe(0); // the service refused; the fixture backend never created a user
  await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Email address' })).toHaveValue(EMAIL);
  await expect(page.getByRole('alert')).not.toContainText('my-password-is-long');
});

test('S-01 T22 boundary: exactly 15 characters passes the length rule and opens Check your email after one request', async ({ page }) => {
  await openSignup(page);
  await fill(page, '  Meera.Sample@Creative.TEST ', 'abcdefghijklmno');
  await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toBeVisible();
  await expect(page.getByText(M7)).toBeVisible();
  expect(await signupCalls(page)).toBe(1);
});

test('S-01 T23 a mismatched confirmation shows M4 and makes no request; a short password reports M3 before M4', async ({ page }) => {
  await openSignup(page);
  await fill(page, EMAIL, GOOD, 'Tulip-lantern-orbiX');
  await expect(page.getByRole('alert')).toContainText(M4);
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByLabel('Confirm password', { exact: true }).fill('other');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(M3);
  expect(await signupCalls(page)).toBe(0);
});

test('S-01 T24 offline sign-up shows M11 and keeps the entries; no account and no Check-your-email view', async ({ page }) => {
  await openSignup(page, 'offline');
  await fill(page, EMAIL, GOOD);
  await expect(page.getByRole('alert')).toContainText(M11);
  await expect(page.getByRole('textbox', { name: 'Email address' })).toHaveValue(EMAIL);
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue(GOOD);
  await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toHaveCount(0);
  expect(await signupCalls(page)).toBe(0);
});

for (const pwd of ['my-password-is-long', 'abc123456abcdefg', 'QWERTY-xyz-lantern']) {
  blockedTest('P28', `S-01 T25 a 15+ character password containing a banned word (${pwd}) shows M5 locally with zero requests`, 'V1', async ({ page }) => {
    await openSignup(page);
    await fill(page, EMAIL, pwd);
    await expect(page.getByRole('alert')).toContainText(M5);
    await expect(page.getByRole('alert')).not.toContainText(M3);
    expect(await signupCalls(page)).toBe(0);
    await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toHaveCount(0);
  });
}

blockedTest('P28', 'S-01 T26 order: a banned-word password with a mismatched confirmation reports M5 before M4', 'V1', async ({ page }) => {
  await openSignup(page);
  await fill(page, EMAIL, 'my-password-is-long', 'my-password-is-lonX');
  await expect(page.getByRole('alert')).toContainText(M5);
  await expect(page.getByRole('alert')).not.toContainText(M4);
  expect(await signupCalls(page)).toBe(0);
});

test('S-01 T27 invalid email shows M1 and empty password shows M2, each with zero requests', async ({ page }) => {
  await openSignup(page);
  await fill(page, 'not-an-email', GOOD);
  await expect(page.getByRole('alert')).toContainText('Enter a valid email address.');
  await page.getByRole('textbox', { name: 'Email address' }).fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill('');
  await page.getByLabel('Confirm password', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Enter your password.');
  expect(await signupCalls(page)).toBe(0);
});

test('S-01 T28 boundary: length counts characters, so 15 emoji pass the length rule', async ({ page }) => {
  await openSignup(page);
  await fill(page, EMAIL, '😀'.repeat(15));
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toBeVisible();
  expect(await signupCalls(page)).toBe(1);
});
