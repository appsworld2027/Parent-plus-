// The shell with V6 on: a coach with an academy still reaches every earlier screen until its V6 screen ships.
import { expect, test } from '@playwright/test';
import { backend } from '../../e2e/support/backend';

test('signed in with V6 on: earlier screens open, and nothing is lost on the way', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await backend(page, { academy: true, readyClass: true });
  await page.goto('/'); await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  // Today is a V6 screen; a tab V6 has no screen for yet opens the earlier one.
  await expect(page.getByTestId('v6-today')).toBeVisible();
  await page.getByRole('button', { name: 'Classes', exact: true }).first().click();
  await expect(page.getByTestId('workspace-scroll')).toBeVisible();
  for (const tab of ['Schedule', 'Students', 'Fees']) { await page.getByRole('tab', { name: tab, exact: true }).click(); await expect(page.getByRole('tab', { name: tab, exact: true })).toHaveAttribute('aria-current', 'page'); }
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await expect(page.getByTestId('v6-today')).toBeVisible();
  expect(errors).toEqual([]);
});
