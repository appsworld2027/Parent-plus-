// Browser tests for docs/product/teaching-path/ACCEPTANCE.md (B2: TP-02, 06, 07, 14). Fictional data; device storage only.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

async function openBatch(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Open batch Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Teaching path', exact: true })).toBeVisible();
}
test('TP-14 a coach describes teaching, edits the draft, approves; it survives a reload; parents are told nothing is shared yet', async ({ page }) => {
  await openBatch(page);
  await expect(page.getByText('Only you can see this for now. Parents do not see it yet.')).toBeVisible();
  await expect(page.getByText('No teaching path yet')).toBeVisible();
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByLabel('Describe how you teach', { exact: true }).fill('First month we roll and pinch clay. Then pinch pots.');
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await expect(page.getByText(/Template draft/)).toBeVisible();
  await page.getByLabel('Stage 1 name', { exact: true }).fill('Fictional first month');
  await page.getByRole('button', { name: 'Approve path', exact: true }).click();
  await expect(page.getByText('Approved version 1')).toBeVisible(); await expect(page.getByText(/Fictional first month/)).toBeVisible();
  await page.reload(); await page.getByRole('tab', { name: 'Students', exact: true }).click(); await page.getByRole('button', { name: 'Batches', exact: true }).click(); await page.getByRole('button', { name: 'Open batch Fictional Clay Class', exact: true }).click();
  await expect(page.getByText('Approved version 1')).toBeVisible();
});
test('TP-02 a blank description is refused with a message', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await expect(page.getByText('Describe how you teach, in a few sentences.', { exact: true }).last()).toBeVisible();
});
test('TP-07 approving with an empty stage name is refused and nothing is approved', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByLabel('Describe how you teach', { exact: true }).fill('We roll clay.');
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await page.getByLabel('Stage 1 name', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Approve path', exact: true }).click();
  await expect(page.getByText('Stage 1: give it a name.')).toBeVisible(); await expect(page.getByText('Approved version 1')).toHaveCount(0);
});
test('TP-06 editing after approval keeps version 1 in view until approved again, then shows version 2', async ({ page }) => {
  await openBatch(page);
  const make = async (name: string) => { await page.getByLabel('Describe how you teach', { exact: true }).fill('We roll clay.'); await page.getByRole('button', { name: 'Draft my path', exact: true }).click(); await page.getByLabel('Stage 1 name', { exact: true }).fill(name); };
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click(); await make('Fictional v1');
  await page.getByRole('button', { name: 'Approve path', exact: true }).click(); await expect(page.getByText('Approved version 1')).toBeVisible();
  await page.getByRole('button', { name: 'Describe changes to how you teach', exact: true }).click(); await make('Fictional v2');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByText('Draft (not approved)')).toBeVisible(); await expect(page.getByText(/Fictional v1/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue editing draft', exact: true }).click(); await page.getByRole('button', { name: 'Approve path', exact: true }).click();
  await expect(page.getByText('Approved version 2')).toBeVisible();
});

test('TP-16 the coach adds a second stage by hand, names it, and approves two stages', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByLabel('Describe how you teach', { exact: true }).fill('We roll clay.');
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await page.getByRole('button', { name: 'Add stage', exact: true }).click();
  await page.getByLabel('Stage 4 name', { exact: true }).fill('Fictional extra stage');
  await page.getByRole('button', { name: 'Approve path', exact: true }).click();
  await expect(page.getByText('Approved version 1')).toBeVisible(); await expect(page.getByText(/4\. Fictional extra stage/)).toBeVisible();
});

async function approveOne(page: Page, name: string) {
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByLabel('Describe how you teach', { exact: true }).fill('We roll clay.');
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await page.getByLabel('Stage 1 name', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Approve path', exact: true }).click();
}
test('TP-30 approving shares the approved stages (never a draft) with the batch and says so', async ({ page }) => {
  await openBatch(page); await approveOne(page, 'Fictional shared stage');
  await expect(page.getByText('Path approved and shared with parents of this batch.')).toBeVisible();
  await expect(page.getByText(/Parents of children in this batch can see version 1\./)).toBeVisible();
  const published = await page.evaluate(() => (window as any).__pathFixture.published);
  expect(published).toHaveLength(1); expect(JSON.stringify(published[0])).toContain('Fictional shared stage');
});
test('TP-32 if sharing fails the path stays approved on the device, the coach is told, and Share with parents retries once', async ({ page }) => {
  await openBatch(page); await page.evaluate(() => { (window as any).__pathFixture = { published: [], fails: 1 }; });
  await approveOne(page, 'Fictional retry stage');
  await expect(page.getByText(/Path approved and kept on this device\. Could not share with parents yet\./)).toBeVisible();
  await expect(page.getByText('Approved version 1')).toBeVisible(); await expect(page.getByText('Only you can see this for now. Parents do not see it yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Share with parents', exact: true }).click();
  await expect(page.getByText('Shared with parents of this batch.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Share with parents', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__pathFixture.published.length)).toBe(1);
});
