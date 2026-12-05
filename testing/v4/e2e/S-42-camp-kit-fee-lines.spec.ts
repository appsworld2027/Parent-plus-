// S-42 browser leg (CP-J7, CP-J8): the coach creates a camp with capacity, fee and kit fee from Menu > "Packs, terms, camps".
// Prototype v4 view `feetypes` ("Packs, terms and camps", type Camp). Fictional data; fixture backend.
import { expect, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';

async function openPacks(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click();
  await page.getByRole('button', { name: 'Packs, terms, camps', exact: true }).click();
}
blockedTest('P44', 'S-42 T7 the camp form takes a capacity of 10, a fee of 2000 and a kit fee of 300 and shows them as separate lines', 'V7', async ({ page }) => {
  await openPacks(page);
  await expect(page.getByRole('button', { name: 'Add a camp', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Add a camp', exact: true }).click();
  await expect(page.getByLabel('Camp capacity', { exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByLabel('Camp capacity', { exact: true }).fill('10');
  await page.getByLabel('Camp fee', { exact: true }).fill('2000');
  await page.getByLabel('Camp kit fee', { exact: true }).fill('300');
  await page.getByRole('button', { name: 'Save camp', exact: true }).click();
  await expect(page.getByText('Fee ₹2,000', { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Kit ₹300', { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Capacity 10', { exact: true })).toBeVisible({ timeout: 3000 });
});
