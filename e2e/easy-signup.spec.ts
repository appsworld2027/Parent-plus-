// Founder decision 5 Dec 2026 (pre-launch, DEBT-21): sign-up must be easy. With "Confirm email" turned OFF on the auth service, sign-up returns a
// session at once; the coach is signed straight in and no screen asks for a confirmed email. With confirmation ON (session: null) the
// "Check your email" panel stays (locked SU-01). Fictional data; fixture backend; no request leaves the browser.
import { expect, test, type Page } from '@playwright/test';
import { backend } from './support/backend';

// Wraps the fixture: /signup answers like the service does with autoconfirm on (a session plus a confirmed user), built from the fixture's own token answer.
async function confirmEmailOff(page: Page) {
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (!raw.includes('/auth/v1/signup')) return original(input, init);
      (window as unknown as { __signups: number }).__signups = ((window as unknown as { __signups?: number }).__signups ?? 0) + 1;
      const token = await original(raw.replace(/\/signup.*$/, '/token?grant_type=password'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'coach@example.test', password: 'x' }) });
      return new Response(await token.text(), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
  });
}
async function signUp(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByRole('textbox', { name: 'Email address' }).fill('coach@example.test');
  await page.getByLabel('Password', { exact: true }).fill('fictional-clay-bowl-river');
  await page.getByLabel('Confirm password', { exact: true }).fill('fictional-clay-bowl-river');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
}

test('EASY-01 confirmation off: sign-up signs the coach straight in to the workspace, with no "Check your email" and no request to confirm', async ({ page }) => {
  await backend(page, { academy: true });
  await confirmEmailOff(page);
  await signUp(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toHaveCount(0);
  await expect(page.getByText(/verify your email|confirm your e-?mail|email is not confirmed/i)).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __signups: number }).__signups)).toBe(1);
});
test('EASY-02 confirmation off and no academy yet: the new coach reaches workspace setup, not a confirmation screen', async ({ page }) => {
  await backend(page, { academy: false });
  await confirmEmailOff(page);
  await signUp(page);
  await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0, { timeout: 15000 });
  await expect(page.getByText(/verify your email|confirm your e-?mail|email is not confirmed/i)).toHaveCount(0);
});
test('EASY-03 confirmation on (unchanged): the service returns no session, so "Check your email" shows', async ({ page }) => {
  await backend(page, { academy: true });
  await signUp(page);
  await expect(page.getByRole('heading', { name: 'Check your email', exact: true })).toBeVisible();
});
