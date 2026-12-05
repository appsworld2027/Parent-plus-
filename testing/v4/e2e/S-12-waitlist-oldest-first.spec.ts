// S-12 browser leg (CP-J4): the waitlist screen says a free seat goes to one waiting family at a time, oldest first, and only the first family has "Offer seat".
// Prototype v4 `waitlist` view copy: 'A free seat is offered to one waiting family at a time, oldest first.' Fictional data; fixture backend.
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
async function add(page: Page, name: string) {
  await page.getByRole('button', { name: 'Add a trial request', exact: true }).click();
  await page.getByLabel('Trial child name', { exact: true }).fill(name); await page.getByLabel('Trial guardian phone', { exact: true }).fill('+910000000001');
  await page.getByRole('button', { name: 'Save trial request', exact: true }).click();
}
blockedTest('P41', 'S-12 T12 waitlist screen: oldest first copy, one "Offer seat" for the first family only', 'V6', async ({ page }) => {
  await openBatch(page); await add(page, 'Fictional Mira'); await add(page, 'Fictional Veer');
  await page.getByRole('button', { name: 'Waitlist Fictional Mira', exact: true }).click(); await page.getByRole('button', { name: 'Waitlist Fictional Veer', exact: true }).click();
  await expect(page.getByText('A free seat is offered to one waiting family at a time, oldest first.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Offer seat' })).toHaveCount(1, { timeout: 3000 });
});
