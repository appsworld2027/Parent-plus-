// S-23 A note for one child that names another child is refused at approve with "Remove <name>" and nothing reaches a family. Browser leg.
// Oracle: 05-scenarios.md S-23; prototype `speak` P-4 / A.vsapprove: "Remove Aarav from Ria’s note. Nicknames are not detected, so please check."
import { expect } from '@playwright/test';
import { blockedTest } from './blocked';
import { openSpeak } from './voiceStub';

const FILE = require('node:path').join(__dirname, '..', '..', '..', 'e2e', 'fixtures', 'voice-sample.wav');

blockedTest('P38', 'S-23 B1 assigning "Ria made a bowl, unlike Aarav ..." to Ria and sending is refused with "Remove Aarav from Ria’s note ..." and no update is queued', 'V2', async ({ page }) => {
  await openSpeak(page, { scenario: 'cross-child' });
  await page.getByLabel('Upload a recording').setInputFiles(FILE);
  await expect(page.getByText('Review your voice note', { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Assign note 1 to Ria', exact: true }).click();
  await page.getByRole('button', { name: 'Send to parents', exact: true }).click();
  await expect(page.getByText(/Remove Aarav from Ria.s note\. Nicknames are not detected, so please check\./)).toBeVisible({ timeout: 3000 });
  expect(await page.evaluate(() => window.__v4voice.queued)).toEqual([]);
});
