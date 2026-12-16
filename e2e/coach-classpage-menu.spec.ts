import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';
// S-07 T10 route: Menu > "My Class Page" opens the Class Page section directly; FB16-D4 (founder 16 Dec 2026): there is no Listing row any more. Fictional data.
test.use({ viewport: { width: 390, height: 844 } });
async function menu(page: Page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
}
const row = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('CLASSPAGE-01 Menu "My Class Page" opens My Class Page with the preview button; no Listing row and no way back to a listing', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await menu(page); await row(page, 'My Class Page').click();
  await expect(page.getByRole('heading', { name: 'My Class Page', exact: true })).toBeVisible();
  await expect(page.getByText('Your own page for WhatsApp. It is not a public directory.', { exact: true })).toBeVisible();
  await expect(row(page, 'Preview as a parent')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Provider listing', exact: true })).toHaveCount(0);
  await expect(row(page, 'Back to listing')).toHaveCount(0);
  await menu(page); await expect(row(page, 'Listing')).toHaveCount(0);
});
