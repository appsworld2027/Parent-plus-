// Independent review of #726 in a real browser: Back and error help after a bad link (1, 2), touch areas of at least 44 points (4), reduced motion switched on while Welcome is open (9).
import { expect, test } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { big } from './touch';

test('every control on Welcome, Create account and Sign in answers in an area of at least 44 by 44', async ({ page }) => {
  await page.goto('/'); await big(page, ['Get started', 'I already have an account']);
  await page.getByRole('button', { name: 'Get started', exact: true }).click(); await expect(page.getByRole('button', { name: 'Sign up with Google SIMULATED', exact: true })).toBeVisible();
  await big(page, ['Back', 'Sign up as a Parent', 'Show password', 'Create account', 'Sign up with Google SIMULATED', 'Sign in']);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await expect(page.getByRole('button', { name: 'Forgot password?', exact: true })).toBeVisible();
  await big(page, ['Back', 'Sign up as a Parent', 'Show password', 'Forgot password?', 'Sign in', 'Create account']);
});
test('after a bad e-mail link: help is offered, the reference is folded away, and Back opens Welcome', async ({ page }) => {
  await page.goto('/auth/callback?error=access_denied&error_code=otp_expired');
  await expect(page.getByText(/We could not sign you in from this link/)).toBeVisible();
  await expect(page.getByText(/PP-/)).toHaveCount(0); await expect(page.getByRole('link', { name: 'Contact support', exact: true })).toBeVisible();
  await big(page, ['Details']);
  await page.getByRole('button', { name: 'Details', exact: true }).click(); await expect(page.getByText(/^Reference: /)).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click(); await expect(page.getByTestId('v6-welcome')).toBeVisible();
});
test('after a bad recovery link a new one can be requested', async ({ page }) => {
  await page.goto('/auth/recovery?error=access_denied&error_code=otp_expired');
  await expect(page.getByText(/This link could not be used/)).toBeVisible(); await expect(page.getByText(/PP-/)).toHaveCount(0);
  await big(page, ['Request a new link']);
  await page.getByRole('button', { name: 'Request a new link', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Send recovery email', exact: true })).toBeVisible(); await expect(page.getByText(/This link could not be used/)).toHaveCount(0);
});
test('reduced motion switched on during a later slide returns to the first one, still and fully shown', async ({ page }) => {
  await page.clock.install(); await page.goto('/'); await expect(page.getByTestId('v6-welcome')).toBeVisible();
  await page.clock.runFor(12_000); await expect(page.getByTestId('v6-slide-0')).toHaveAttribute('aria-hidden', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.clock.runFor(200);
  await expect(page.getByTestId('v6-slide-1')).toHaveCount(0);
  const first = page.getByTestId('v6-slide-0'); await expect(first).not.toHaveAttribute('aria-hidden', 'true');
  expect(await first.evaluate(e => [getComputedStyle(e).opacity, getComputedStyle(e).transform])).toEqual(['1', 'none']);
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.clock.runFor(2000); await expect(page.getByTestId('v6-slide-1')).toHaveCount(1);
});
// Review of #729: the small controls on the two setup screens (the subject chips are drawn 38 apart and cannot reach further).
test('Back, Clear, Paste and Continue on the setup screens answer in an area of at least 44 by 44', async ({ page }) => {
  await backend(page, { academy: false }); await page.goto('/');
  await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await expect(page.getByTestId('v6-toast')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible(); // else the Back of the screen that goes is measured
  await big(page, ['Back', 'Continue']);
  await page.getByLabel('Name', { exact: true }).fill('Ananya'); await page.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click(); await expect(page.getByTestId('v6-academy')).toBeVisible();
  await big(page, ['Back', 'Clear', 'Paste', 'Continue']);
});
