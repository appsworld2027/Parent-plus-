// V7 G7 evidence: app screenshots of the teaching path talk step and approved path, for comparison with v4 prototype views `talk` and `paths`.
// Only runs the capture; assertions are minimal. Output: testing/v4/runs/2026-12-05-v7/screens/app-*.png (fictional data).
import { expect, test } from '@playwright/test';
import { backend, login } from './support/backend';
const out = (n: string) => `testing/v4/runs/2026-12-05-v7/screens/app-${n}.png`;
test('V7 screens: talk step and approved path', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Open batch Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Teaching path', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByLabel('What do you do with a new child in the first month?', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: out('talk') });
  await page.getByLabel('What do you do with a new child in the first month?', { exact: true }).fill('First month we roll and pinch clay.');
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await expect(page.getByText(/Template draft/)).toBeVisible();
  await page.getByRole('button', { name: 'Approve path', exact: true }).click();
  await expect(page.getByText('Approved version 1')).toBeVisible();
  await page.screenshot({ path: out('paths') });
});
