// QA-DEF-13335: Back on the first setup step must not sign a new coach out and drop what they typed without asking.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function newCoach(page: Page) {
  await backend(page, { academy: false });
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click(); await expect(page.getByTestId('v6-profile')).toBeVisible();
}

test('Back on Your profile asks first; staying keeps what was typed; signing out is a choice', async ({ page }) => {
  await newCoach(page);
  await page.getByLabel('Name', { exact: true }).fill('Fictional Asha');
  await button(page, 'Back').click();
  await expect(page.getByText('Sign out?', { exact: true })).toBeVisible();
  await button(page, 'Keep setting up').click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Fictional Asha');
  await button(page, 'Back').click(); await button(page, 'Sign out').click();
  await expect(page.getByTestId('v6-profile')).toHaveCount(0);
});
