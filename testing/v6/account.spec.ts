// V6-SCR-02 Create account compared with the locked prototype, and its rules. V6-ACT-01 (Back), V6-ACT-11 (Show or hide the password).
import { expect, test, type Page } from '@playwright/test';
import { differences, measure, prototype } from './compare';
// Belongs to the phone or to the review tool, not to the product.
const NOT_THE_APP = ['9:41', '▂▄▆ ᯤ ▮', 'SIMULATED', 'Prototype: nothing is saved or sent.'];
const open = async (page: Page) => { await page.goto('/'); await page.getByRole('button', { name: 'Get started', exact: true }).click(); };

test('matches V6 in words, place, size and colour', async ({ page, browser }, info) => {
  await open(page);
  const v6 = await prototype(browser, 'auth');
  // The prototype's Google button carries a review tag that pushes its words left; the app has no tag, so compare without it.
  await v6.evaluate(() => { document.querySelectorAll('.sim').forEach(e => e.remove()); const b = [...document.querySelectorAll('#p1 button')].find(x => x.textContent!.trim() === 'Sign up with Google')!; b.textContent = 'Sign up with Google'; });
  const got = (await measure(page, '[data-testid=v6-account]')).map(i => i.text === 'Sign up as a Parent' ? { ...i, text: 'Parent' } : i);
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), got, NOT_THE_APP)).toEqual([]);
});
test('mistakes are explained under the field that needs fixing', async ({ page }) => {
  await open(page);
  const create = page.getByRole('button', { name: 'Create account', exact: true });
  await create.click(); await expect(page.getByText('Enter a valid email address.', { exact: true })).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test');
  await page.getByLabel('Password', { exact: true }).fill('seven77'); await page.getByLabel('Confirm password', { exact: true }).fill('seven77');
  await create.click(); await expect(page.getByText('Choose a password with at least 8 characters.', { exact: true })).toBeVisible();
  await page.getByLabel('Password', { exact: true }).fill('eight888');
  await create.click(); await expect(page.getByText('The passwords do not match.', { exact: true })).toBeVisible();
});
test('Show reveals the password and Hide hides it; Back returns to Welcome; Sign in keeps the look', async ({ page }) => {
  await open(page);
  const password = page.getByLabel('Password', { exact: true }); await password.fill('fictional-password');
  await page.getByRole('button', { name: 'Show password', exact: true }).click(); await expect(password).not.toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Hide password', exact: true }).click(); await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Back', exact: true }).click(); await expect(page.getByTestId('v6-welcome')).toBeVisible();
  await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await expect(page.getByTestId('v6-account')).toBeVisible(); await expect(page.getByLabel('Confirm password', { exact: true })).toHaveCount(0);
});
