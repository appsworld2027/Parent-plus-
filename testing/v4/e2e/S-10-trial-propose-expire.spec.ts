// S-10 browser leg (CP-J2): a proposed time is "not booked" until the parent confirms, and a closed request allows no action.
// Prototype v4 `trial` view copy: 'Not booked. The parent must confirm.' and 'This request is closed. No further action is allowed.' Fictional data; fixture backend.
import { expect, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';

async function openBatch(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Open batch Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Trial requests', exact: true })).toBeVisible();
}
blockedTest('P41', 'S-10 T10 a proposed time shows "Not booked. The parent must confirm." and the request reads Proposed', 'V6', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Add a trial request', exact: true }).click();
  await page.getByLabel('Trial child name', { exact: true }).fill('Fictional Aditya'); await page.getByLabel('Trial guardian phone', { exact: true }).fill('+910000000001');
  await page.getByRole('button', { name: 'Save trial request', exact: true }).click();
  await page.getByLabel('Proposed day and time for Fictional Aditya', { exact: true }).fill('Thu 3 Dec 5 pm');
  await page.getByRole('button', { name: 'Propose a time for Fictional Aditya', exact: true }).click();
  await expect(page.getByText('Not booked. The parent must confirm.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Fictional Aditya · Proposed')).toBeVisible({ timeout: 3000 });
});
