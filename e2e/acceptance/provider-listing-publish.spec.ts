// LOCKED acceptance tests for the provider listing, rewritten in a founder-requested contract PR.
// FB16-D4 (founder, chat, 16 Dec 2026): the separate provider listing is merged into the coach page (My Class Page) and
// its screen is parked until a public directory returns. The earlier LP-02..LP-12 tests are in Git history at deee3486
// (this file) and come back with the directory. These tests lock the merged behaviour. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../support/backend';

test.use({ viewport: { width: 390, height: 844 } });
const row = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function menu(page: Page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
}

test('LP-FB16-01 the owner menu has no Listing row; My Class Page opens the one coach page with no way back to a listing', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await menu(page);
  await expect(row(page, 'Listing')).toHaveCount(0);
  await row(page, 'My Class Page').click();
  await expect(page.getByRole('heading', { name: 'My Class Page', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Provider listing', exact: true })).toHaveCount(0);
  await expect(row(page, 'Back to listing')).toHaveCount(0);
});
