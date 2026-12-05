// S-11 browser leg (CP-J3): enrolling a trial child whose name matches an enrolled child shows the warning and never merges.
// Prototype v4 `convert` view copy: 'A child with this name already exists. Records are never merged by name.' and 'Parent confirmed joining?'.
// Fixture: the fixture backend already enrols "Fictional Ria"; the trial child is also "Fictional Ria".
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
blockedTest('P41', 'S-11 T8 a same-name trial child shows "A child with this name already exists. Records are never merged by name."', 'V6', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Add a trial request', exact: true }).click();
  await page.getByLabel('Trial child name', { exact: true }).fill('Fictional Ria'); await page.getByLabel('Trial guardian phone', { exact: true }).fill('+910000000001');
  await page.getByRole('button', { name: 'Save trial request', exact: true }).click();
  await page.getByLabel('Proposed day and time for Fictional Ria', { exact: true }).fill('Sat 5 Dec 11 am');
  await page.getByRole('button', { name: 'Propose a time for Fictional Ria', exact: true }).click();
  await page.getByRole('button', { name: 'Accept Fictional Ria', exact: true }).click();
  await expect(page.getByText('A child with this name already exists. Records are never merged by name.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Parent confirmed joining?')).toBeVisible({ timeout: 3000 });
});
