// Browser tests for docs/product/trial-requests/ACCEPTANCE.md (TR-01..). Fictional data; fixture backend. Database rules: tests/trial-requests-candidate.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

// FB19 C34 (founder, 21 Dec 2026): Trial requests left the batch page for the Explore section, which has no per-batch host yet. These specs open the card from the batch page, so they are skipped until Explore mounts TrialRequestsCard (docs/product/fb19-founder-comments/UNDERSTANDING.md).
test.beforeEach(() => { test.skip(true, 'FB19 C34: trial requests are no longer on the batch page; Explore host not built yet'); });

async function openBatch(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'See your batch Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Trial requests', exact: true })).toBeVisible();
}
async function add(page: Page, name: string, phone = '+910000000001') {
  await page.getByRole('button', { name: 'Add a trial request', exact: true }).click();
  await page.getByLabel('Trial child name', { exact: true }).fill(name); await page.getByLabel('Trial guardian phone', { exact: true }).fill(phone);
  await page.getByRole('button', { name: 'Save trial request', exact: true }).click();
}
test('TR-01 empty state, then the coach logs a request and nothing is held', async ({ page }) => {
  await openBatch(page);
  await expect(page.getByText('No trial requests yet.')).toBeVisible(); await expect(page.getByText('Private to you. Accepting a request holds one seat for 48 hours; it does not enrol anyone.')).toBeVisible();
  const before = await page.getByText(/\d+ students?/).first().textContent();
  await add(page, 'Fictional Trial Tara');
  await expect(page.getByText('Fictional Trial Tara · New request')).toBeVisible(); await expect(page.getByText('Trial request saved. Nothing is held for this child yet.')).toBeVisible();
  expect(await page.getByText(/\d+ students?/).first().textContent()).toBe(before);
});
test('TR-02 a blank name is refused and nothing is saved', async ({ page }) => {
  await openBatch(page); await page.getByRole('button', { name: 'Add a trial request', exact: true }).click();
  await page.getByRole('button', { name: 'Save trial request', exact: true }).click();
  await expect(page.getByText("Enter the child's name.")).toBeVisible();
  expect(await page.evaluate(() => (window as any).__trialFixture?.rows?.length ?? 0)).toBe(0);
});
test('TR-03 accept: decision saved, no seat held, no enrolment; a WhatsApp reply is offered', async ({ page }) => {
  await openBatch(page); await add(page, 'Fictional Trial Tara');
  const before = await page.getByText(/\d+ students?/).first().textContent();
  // Deliberate flow change (DEF-A4): accepting needs a proposed time first.
  await expect(page.getByRole('button', { name: 'Accept Fictional Trial Tara', exact: true })).toHaveCount(0);
  await page.getByLabel('Proposed day and time for Fictional Trial Tara', { exact: true }).fill('Saturday 4 pm');
  await page.getByRole('button', { name: 'Propose a time for Fictional Trial Tara', exact: true }).click();
  await page.getByLabel('Message to the family (optional)', { exact: true }).fill('Saturday 4 pm');
  await page.getByRole('button', { name: 'Accept Fictional Trial Tara', exact: true }).click();
  await expect(page.getByText('A seat is held for 48 hours and nobody is enrolled automatically.')).toBeVisible();
  await expect(page.getByText('Fictional Trial Tara · Accepted')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reply to Fictional Trial Tara on WhatsApp', exact: true })).toBeVisible();
  expect(await page.getByText(/\d+ students?/).first().textContent()).toBe(before);
});
test('TR-04 waitlist gives numbered places in order; decline works', async ({ page }) => {
  await openBatch(page); await add(page, 'Fictional Trial One'); await add(page, 'Fictional Trial Two');
  await page.getByRole('button', { name: 'Waitlist Fictional Trial One', exact: true }).click(); await expect(page.getByText('Fictional Trial One · Waitlisted (number 1)')).toBeVisible();
  await page.getByRole('button', { name: 'Waitlist Fictional Trial Two', exact: true }).click(); await expect(page.getByText('Fictional Trial Two · Waitlisted (number 2)')).toBeVisible();
  await page.getByRole('button', { name: 'Decline Fictional Trial One', exact: true }).click(); await expect(page.getByText('Fictional Trial Two · Waitlisted (number 1)')).toBeVisible();
});
test('TR-05 a failed save keeps the form text and a retry saves once', async ({ page }) => {
  await openBatch(page); await page.evaluate(() => { (window as any).__trialFixture = { rows: [], fails: 1 }; });
  await add(page, 'Fictional Retry Child');
  await expect(page.getByText('Could not save the request. Try again.')).toBeVisible(); await expect(page.getByLabel('Trial child name', { exact: true })).toHaveValue('Fictional Retry Child');
  await page.getByRole('button', { name: 'Save trial request', exact: true }).click();
  await expect(page.getByText('Fictional Retry Child · New request')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__trialFixture.rows.length)).toBe(1);
});
test('TR-06 if the list cannot load the coach is told, nothing is changed, and Try again recovers', async ({ page }) => {
  await page.addInitScript(() => { (window as any).__trialFixture = { rows: [], fails: 0, failLoad: true }; });
  await openBatch(page);
  await expect(page.getByText('Trial requests could not be loaded. Nothing was changed.')).toBeVisible();
  await page.evaluate(() => { (window as any).__trialFixture.failLoad = false; });
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('No trial requests yet.')).toBeVisible();
});
