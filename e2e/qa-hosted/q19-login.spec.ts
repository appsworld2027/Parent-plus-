// Q19 (QA lane A1, 6 Dec 2026): read-only pins on the preview with real parentplus-dev auth.
// No account is created: only fictional, non-existent example.test addresses are used.
// Oracle: V4 prototype + docs/product/login-*/ACCEPTANCE.md. Known defects pinned with test.fail and their QA-DEF id.
import { expect, test } from '@playwright/test';

const unknown = () => `qa-q19-pin-${Date.now()}@example.test`;

test('Q19-L01 sign-in screen loads with no page errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible({ timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('Q19-L02 wrong credentials: neutral message with a reference, no raw service error', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Email address').fill(unknown());
  await page.getByLabel('Password', { exact: true }).fill('Fictional-wrong-pass-2026');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText(/Check your email and password, then try again\. Reference: PP-/).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/invalid_credentials|AuthApiError/)).toHaveCount(0);
});

test('Q19-L03 QA-DEF-1907 Enter in the password field submits sign-in', async ({ page }) => {
  test.fail(true, 'QA-DEF-1907: Enter in Password sends no request on 605aba0f');
  let calls = 0;
  page.on('request', r => { if (r.url().includes('/auth/v1/token')) calls++; });
  await page.goto('/');
  await page.getByLabel('Email address').fill(unknown());
  await page.getByLabel('Password', { exact: true }).fill('Fictional-wrong-pass-2026');
  await page.getByLabel('Password', { exact: true }).press('Enter');
  await expect.poll(() => calls, { timeout: 8_000 }).toBeGreaterThan(0);
});

test('Q19-L04 QA-DEF-1908 recovery screen has coach-facing copy (no "coding partner")', async ({ page }) => {
  test.fail(true, 'QA-DEF-1908: subtitle says "Never share it with your coding partner." on 605aba0f');
  await page.goto('/');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByRole('button', { name: 'Send recovery email' })).toBeVisible();
  await expect(page.getByText(/coding partner/)).toHaveCount(0);
});

test('Q19-L05 recovery for an unknown address shows the neutral message once', async ({ page }) => {
  let calls = 0;
  page.on('request', r => { if (r.url().includes('/auth/v1/recover')) calls++; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email address').fill(unknown());
  await page.getByRole('button', { name: 'Send recovery email' }).dblclick();
  await expect(page.getByText(/If an account exists, a recovery email will arrive/).first()).toBeVisible({ timeout: 20_000 });
  expect(calls).toBe(1);
});

test('Q19-L06 sign-up refusals make no request (empty, 14 characters, mismatch)', async ({ page }) => {
  let calls = 0;
  page.on('request', r => { if (r.url().includes('/auth/v1/signup')) calls++; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Create an account' }).click();
  const go = page.getByRole('button', { name: 'Create account' });
  await go.click();
  await expect(page.getByText('Enter a valid email address.').first()).toBeVisible();
  await page.getByLabel('Email address').fill(unknown());
  await page.getByLabel('Password', { exact: true }).fill('short-pass-14c');
  await page.getByLabel('Confirm password').fill('short-pass-14c');
  await go.click();
  await expect(page.getByText(/at least 15 characters\. A few unrelated words work well\./).first()).toBeVisible();
  await page.getByLabel('Password', { exact: true }).fill('Tulip-lantern-orbit');
  await page.getByLabel('Confirm password').fill('Tulip-lantern-orbitx');
  await go.click();
  await expect(page.getByText('The passwords do not match.').first()).toBeVisible();
  expect(calls).toBe(0);
});
