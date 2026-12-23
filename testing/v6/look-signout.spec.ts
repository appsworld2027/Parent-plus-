// SO-01 with V6 on: signing out leaves nothing of the saved look on the device, so no name and no gender.
import { expect, test, type Page } from '@playwright/test';
import { account, openPersonalise, signIn } from './lookFixture';

const kept = (page: Page) => page.evaluate(() => Object.entries({ ...sessionStorage, ...localStorage }).filter(([k, v]) => k.includes('v6look') || String(v).includes('Zebulon')).map(([k]) => k));

test('signing out removes the coach’s name, gender and look from the device', async ({ page }) => {
  await signIn(page, { ...account('drawing', 'F'), name: 'Zebulon' }); await openPersonalise(page);
  await expect.poll(async () => (await kept(page)).length).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Continue to Today', exact: true }).click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible();
  await expect.poll(() => kept(page)).toEqual([]);
  await page.reload();
  expect(await kept(page)).toEqual([]);
});
