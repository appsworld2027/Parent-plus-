// S-21 Two children share a first name: the sentence goes to Needs assigning and approve is blocked until the coach assigns or discards it. Browser leg.
// Oracle: 05-scenarios.md S-21; prototype `speak` P-2: "Needs assigning (1)", "Assign or discard 1 unassigned item first.". Unit and database twins in testing/v4/unit/voice and testing/v4/db/voice.
import { expect, test } from '@playwright/test';
import { blockedTest } from './blocked';
import { openSpeak } from './voiceStub';

const FILE = require('node:path').join(__dirname, '..', '..', '..', 'e2e', 'fixtures', 'voice-sample.wav');
async function toReview(page: import('@playwright/test').Page) {
  await openSpeak(page, { scenario: 'needs-assigning' });
  await page.getByLabel('Upload a recording').setInputFiles(FILE);
  await expect(page.getByText('Review your voice note', { exact: true })).toBeVisible({ timeout: 15_000 });
}
const send = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Send to parents', exact: true });

test('S-21 B1 the shared-name sentence waits unassigned and Send is disabled; nothing is queued for any family', async ({ page }) => {
  await toReview(page);
  await expect(page.getByRole('textbox', { name: 'Note for Unassigned note 2' })).toHaveValue('Ria made a lovely flower.');
  await expect(send(page)).toBeDisabled();
  expect(await page.evaluate(() => window.__v4voice.queued)).toEqual([]); expect(await page.evaluate(() => window.__v4voice.finished)).toEqual([]);
});

test('S-21 B2 N1 assigning the sentence to Ria Das enables Send; the choice is saved first and only Ria Das gets that note', async ({ page }) => {
  await toReview(page);
  await page.getByRole('button', { name: 'Assign note 2 to Fictional Ria Das', exact: true }).click();
  await expect(send(page)).toBeEnabled(); await send(page).click();
  await expect(page.getByText("Sent to each child's parent in the app.", { exact: true })).toBeVisible();
  const v = await page.evaluate(() => window.__v4voice);
  expect(v.assigned).toEqual([{ item: '00000000-0000-0000-0000-00000000e002', student: '00000000-0000-0000-0000-0000000000d2' }]);
  expect(v.queued).toHaveLength(2); expect(v.queued.map(q => q.students.length)).toEqual([1, 1]);
  expect(v.calls.indexOf('assign_voice_draft_item')).toBeLessThan(v.calls.indexOf('queue_parent_feedback'));
});

test('S-21 B3 N2 skipping (discarding) the sentence enables Send; only the first child’s note is queued and the item is closed as skipped', async ({ page }) => {
  await toReview(page);
  await page.getByRole('button', { name: 'Skip Unassigned note 2', exact: true }).click();
  await expect(send(page)).toBeEnabled(); await send(page).click();
  await expect(page.getByText("Sent to each child's parent in the app.", { exact: true })).toBeVisible();
  const v = await page.evaluate(() => window.__v4voice);
  expect(v.queued).toHaveLength(1); expect(v.finished[0].skipped).toEqual(['00000000-0000-0000-0000-00000000e002']);
});

blockedTest('P38', 'S-21 B4 the screen has a "Needs assigning (1)" section and says "Assign or discard 1 unassigned item first."', 'V2', async ({ page }) => {
  await toReview(page);
  await expect(page.getByText('Needs assigning (1)', { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Assign or discard 1 unassigned item first.', { exact: false })).toBeVisible({ timeout: 3000 });
});
