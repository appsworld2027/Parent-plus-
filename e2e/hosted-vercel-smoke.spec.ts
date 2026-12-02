import { expect, test } from '@playwright/test';
import { backend, login } from './support/backend';
import { parentBackend } from './support/parentBackend';

// These tests run against the founder-approved deployed Vercel bundle.
// Playwright performs real Chromium clicks and text entry. The support fixtures
// intercept Supabase requests and use fictional in-browser data; this is UI
// acceptance, not a live Supabase persistence test.
test.use({
  baseURL: 'https://parent-plus-varcel.vercel.app',
  viewport: { width: 412, height: 915 },
});

test('HOSTED-01 Vercel loads Coach sign-in and a fictional owner can open Today', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true });
  await login(page);

  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Coach Plus', { exact: true })).toBeVisible();
  await expect(page.getByText('Fictional Test Academy', { exact: true })).toBeVisible();
  await expect(page.getByText('· Owner')).toBeVisible();
});

test('HOSTED-02 real browser clicks navigate through all primary Coach tabs', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true });
  await login(page);

  for (const name of ['Schedule', 'Post', 'Students', 'Fees', 'Today']) {
    const tab = page.getByRole('tab', { name, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-current', 'page');
  }
});

test('HOSTED-03 sign-in validation keeps the user on the form', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('valid email');

  await page.getByRole('textbox', { name: 'Email address' }).fill('coach@example.test');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Enter your password');
  await expect(page.getByRole('textbox', { name: 'Email address' })).toHaveValue('coach@example.test');
});

test('HOSTED-04 Parent and Coach signup entry points open the correct registration screens', async ({ page }) => {
  await parentBackend(page);
  await page.goto('/');

  await page.getByRole('link', { name: 'Sign up as a Parent', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('parent/signup$'));
  await expect(page.getByText('YOUR FAMILY WORKSPACE', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Confirm password', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Back to sign in', exact: true }).click();
  await page.getByRole('link', { name: 'Sign up as a Coach', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('coach/signup$'));
  await expect(page.getByText('YOUR COACH WORKSPACE', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Confirm password', { exact: true })).toBeVisible();
});
