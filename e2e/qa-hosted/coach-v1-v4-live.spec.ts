// Q8 (QA lane B, Coach V1-V4): real preview + real parentplus-dev auth, no fixture transport.
// Read-only: only a sign-in attempt with a fictional, non-existent example.test account (no account is created).
// Pins what Q8 observed hands-on on 5 Dec 2026. Oracle: coach-plus-prototype-v4.html ("Welcome back.", "Sign in").
import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';

const DIR = process.env.QA_Q8_SCREENSHOT_DIR || 'qa-results/q8-coach-v1-v4/screenshots';
const shot = (page: Page, id: string, step: string) => page.screenshot({ path: join(DIR, `${id}--${step}.png`), fullPage: true });

test('Q8-V1-L01 sign-in screen loads from the preview with no page errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const t0 = Date.now();
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible({ timeout: 20_000 });
  test.info().annotations.push({ type: 'time-to-sign-in-ms', description: String(Date.now() - t0) });
  await expect(page.getByRole('textbox', { name: 'Email address' })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
  await shot(page, 'Q8-V1-L01', '01-signin');
});

test('Q8-V1-L02 unknown account against real parentplus-dev: plain message, no raw error, stays on sign-in', async ({ page }) => {
  const authCalls: number[] = [];
  page.on('response', r => { if (r.url().includes('/auth/v1/token')) authCalls.push(r.status()); });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Email address' }).fill(`qa-coach-q8-${Date.now()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('Fictional-wrong-pass-2026');
  await shot(page, 'Q8-V1-L02', '01-filled');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect.poll(() => authCalls.length, { timeout: 15_000 }).toBeGreaterThan(0);
  expect(authCalls[0]).toBe(400);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toHaveCount(0);
  await expect(page.getByText(/invalid_credentials|AuthApiError|Invalid login credentials/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await shot(page, 'Q8-V1-L02', '02-error');
});

test('Q8-V1-L03 empty submit makes zero auth requests', async ({ page }) => {
  let calls = 0;
  page.on('request', r => { if (r.url().includes('/auth/v1/')) calls++; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForTimeout(1500);
  expect(calls).toBe(0);
  await shot(page, 'Q8-V1-L03', '01-empty-submit');
});
