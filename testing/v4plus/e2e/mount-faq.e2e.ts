import { expect, test } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
// L13 mount 5 (flag ON: run with EXPO_PUBLIC_PERSONALISED_SPACE=on). Menu → Settings and account → "Your answers for
// parents" opens the coach FAQ editor; the top-bar back returns to Settings and account. Fictional fixture backend (owner).
test.use({ viewport: { width: 390, height: 844 } });

test('MOUNT-07 Settings and account → Your answers for parents → editor → Back', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and account', exact: true }).click();
  await expect(page.getByText('What the page FAQ says when parents ask', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Your answers for parents', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your answers for parents', exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('heading', { name: 'Settings and account', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings and account', exact: true })).toBeVisible();
});
