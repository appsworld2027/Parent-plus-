// S-24 Transcription fails: the coach sees a retry, the recording is kept, nothing is sent; trying again succeeds without recording again. Browser leg.
// Oracle: 05-scenarios.md S-24; prototype `speak` fail: "We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent." + "Try again".
import { expect, test } from '@playwright/test';
import { blockedTest } from './blocked';
import { openSpeak } from './voiceStub';

const FILE = require('node:path').join(__dirname, '..', '..', '..', 'e2e', 'fixtures', 'voice-sample.wav');
async function failFirst(page: import('@playwright/test').Page) {
  await openSpeak(page, { failDraftTimes: 1 });
  await page.getByLabel('Upload a recording').setInputFiles(FILE);
  await expect(page.getByText('The draft could not be made. Your recording is kept. Try again.', { exact: true })).toBeVisible({ timeout: 15_000 });
}

test('S-24 B1 after a transcription failure the recording is kept, nothing is sent and nothing is discarded', async ({ page }) => {
  await failFirst(page);
  const v = await page.evaluate(() => window.__v4voice);
  expect(v.noteIds).toHaveLength(1); expect(v.draftNotes).toEqual([v.noteIds[0]]); expect(v.queued).toEqual([]); expect(v.finished).toEqual([]); expect(v.calls).not.toContain('discard_voice_note');
});

blockedTest('P38', 'S-24 B2 a "Try again" button asks for the draft again with the SAME recording and then shows the review', 'V2', async ({ page }) => {
  await failFirst(page);
  await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('Review your voice note', { exact: true })).toBeVisible({ timeout: 5000 });
  const v = await page.evaluate(() => window.__v4voice); expect(v.noteIds).toHaveLength(1); expect(v.draftNotes).toEqual([v.noteIds[0], v.noteIds[0]]);
});

blockedTest('P38', 'S-24 B3 the failure screen promises the retention: "The audio is kept up to 24 hours. Nothing was sent."', 'V2', async ({ page }) => {
  await failFirst(page);
  await expect(page.getByText('We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent.', { exact: false })).toBeVisible({ timeout: 3000 });
});
