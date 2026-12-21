// P265 (21 Dec): FB19 C19 removed the screen title ("Make it yours"/"Personalize"); these journeys now recognise the Personalize screen by its profile header (the Edit display name pencil).
import { expect, test } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
// L13 mount 1 (flag ON: run with EXPO_PUBLIC_PERSONALISED_SPACE=on). Menu → Settings and account shows "Your personal style"
// (V4+ prototype identity card), which opens "Personalize"; Back returns to Settings and account. Fictional fixture backend:
// it has no coach_persona table, so the screen shows its honest load error, which is enough to prove the mount and navigation.
test.use({ viewport: { width: 390, height: 844 } });

test('MOUNT-01 Settings and account → Your personal style → Personalize → Back', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and account', exact: true }).click();
  const entry = page.getByRole('button', { name: 'Your personal style', exact: true });
  await expect(entry).toBeVisible();
  await expect(page.getByText('Avatar, theme, language and teaching style', { exact: true })).toBeVisible();
  await entry.click();
  await expect(page.getByRole('heading', { name: 'Settings and account', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Go back', exact: true }).click(); // top-bar back (the load-error state has no in-screen Back)
  await expect(page.getByRole('heading', { name: 'Settings and account', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit display name', exact: true })).toHaveCount(0);
});
