import { expect, test } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
// L13 mount 2 (flag ON: run with EXPO_PUBLIC_PERSONALISED_SPACE=on). The personalised Today cards open the studios in place
// of Today (prototype: Try this card → idea, glance → overview); the top-bar back returns to Today. Fictional fixture backend
// (its coach has no class in the next weeks, so the next-class card asks for class days instead of opening a plan).
test.use({ viewport: { width: 390, height: 844 } });

async function today(page: import('@playwright/test').Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
}

test('MOUNT-02 Try this card → Try this out → Add to my next class → Your suggested session → Back to Today', async ({ page }) => {
  await today(page);
  const card = page.getByTestId('suggested-activity'); // FB18 B: the Try This idea is the Suggested activity bubble
  await expect(card).toBeVisible({ timeout: 15000 });
  await card.click();
  await expect(page.getByRole('heading', { name: 'Try this out', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Add to my next class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your suggested session', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByTestId('suggested-activity')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your suggested session', exact: true })).toHaveCount(0);
});

test('MOUNT-03 glance card → Your coaching at a glance → Back to Today', async ({ page }) => {
  await today(page);
  await page.getByRole('button', { name: 'A little look at your coaching world', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your coaching at a glance', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'A little look at your coaching world', exact: true })).toBeVisible();
});
