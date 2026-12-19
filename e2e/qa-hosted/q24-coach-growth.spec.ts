// Q24 (Q18 lane B2, Coach growth and trials): read-only checks against the preview + real parentplus-dev.
// No account is created and nothing is written. Signed-in write journeys live in
// testing/archive/2026-12-06/Q18-B2/scripts/ (run them through qa-hosted-write-journeys.yml; password from env only).
// Oracle: coach-plus-prototype-v4.html visitor view ("This page is not available.") and S-07 (stopped page serves nothing).
import { expect, test } from '@playwright/test';

test('Q24-VIS-01 unknown 64-character page link shows "not available" and no form', async ({ page }) => {
  await page.goto('/c/' + 'x'.repeat(64));
  await expect(page.getByText('This page is not available. Ask the coach for a new link.')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Send trial request' })).toHaveCount(0);
});

test('Q24-VIS-02 a page link whose sharing was stopped serves nothing (S-07 N4)', async ({ page }) => {
  // Token of the fictional Q24 coach page, shared then stopped on 6 Dec 2026.
  await page.goto('/c/20ba56d61b324d91b5f52b19f1a5284db3486d2309dc4960899f0d2b0906b0f9');
  await expect(page.getByText('This page is not available. Ask the coach for a new link.')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Clay modelling')).toHaveCount(0);
});

test('Q24-SU-01 coach sign-up: empty and short-password submits make no auth request', async ({ page }) => {
  let calls = 0;
  page.on('request', r => { if (r.url().includes('/auth/v1/signup')) calls++; });
  await page.goto('/coach/signup');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter a valid email address.').first()).toBeVisible();
  await page.getByRole('textbox', { name: 'Email address' }).fill('qa-q24-nosend@example.test');
  await page.getByLabel('Password', { exact: true }).fill('short1');
  await page.getByLabel('Confirm password').fill('short1');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText(/at least 6 characters/).first()).toBeVisible();
  expect(calls).toBe(0);
});
