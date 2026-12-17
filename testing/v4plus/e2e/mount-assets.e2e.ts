import { expect, test } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
// L13 mount 4 (flag ON: run with EXPO_PUBLIC_PERSONALISED_SPACE=on). Menu → Settings and account → "Made for you to share"
// opens the asset host. The fixture backend does not serve get_my_coach_page, so the host fails closed with its honest
// load error and Try again (no assets made); the top-bar back returns to Settings and account. Fictional fixture backend.
test.use({ viewport: { width: 390, height: 844 } });

test('MOUNT-05 Settings and account → Made for you to share → fails closed without the page → Back', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and account', exact: true }).click();
  await page.getByRole('button', { name: 'Made for you to share', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Could not load this right now.' })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings and account', exact: true })).toBeVisible();
});
