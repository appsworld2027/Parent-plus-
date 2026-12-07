// S-25 Recording reaches 180 seconds: it stops by itself and uses what was said, no loss; the coach sees why it stopped. Browser leg with a fake clock.
// Oracle: 05-scenarios.md S-25; prototype v4 `speak`: "Reached 180 seconds. We used what was said." Unit twin: testing/v4/unit/voice/S-25-recording-cap.test.tsx.
// The microphone and MediaRecorder are faked (no hardware); the app's own Recorder, upload and draft calls run for real against the fictional stub.
import { expect, test } from '@playwright/test';
import { openSpeak } from './voiceStub';

async function recordFor(page: import('@playwright/test').Page, seconds: number) {
  await openSpeak(page, {}, true);
  // P120 (flaky B2 under 4-worker load): install() alone lets fake time FLOW with real time, so the load-dependent real delay between
  // Start and runFor() moved fake time too, and the app's own fake-clock timers (the 15 s / 45 s request budgets of boundedFetch,
  // started by the upload at the cap) raced real-time-driven fake time. Freezing the clock first makes runFor() the ONLY thing that
  // moves time: the recording is exactly `seconds` long whatever the machine load, and nothing advances fake time behind the upload.
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.getByRole('button', { name: 'Start recording', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Stop recording', exact: true })).toBeVisible();
  await page.clock.runFor(seconds * 1000);
}

test('S-25 B1 at 179 s the recorder is still recording and nothing has been uploaded', async ({ page }) => {
  await recordFor(page, 179);
  await expect(page.getByRole('button', { name: 'Stop recording', exact: true })).toBeVisible();
  await expect(page.getByText('Recording… 179s of 180s', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.__v4voice.calls)).toEqual([]);
});

test('S-25 B2 at 180 s it stops by itself and uploads exactly one 180 second note (no loss), then asks for the draft once', async ({ page }) => {
  await recordFor(page, 180);
  await expect.poll(() => page.evaluate(() => window.__v4voice.createSeconds)).toEqual([180]);
  await expect(page.getByRole('button', { name: 'Stop recording', exact: true })).toHaveCount(0);
  const v = await page.evaluate(() => window.__v4voice);
  expect(v.calls.filter(c => c === 'create_voice_note')).toHaveLength(1); expect(v.calls).toContain('upload'); expect(v.draftNotes).toEqual([v.noteIds[0]]);
});

test('S-25 B3 N1 one second past the cap changes nothing: still exactly one note', async ({ page }) => {
  await recordFor(page, 181);
  await expect.poll(() => page.evaluate(() => window.__v4voice.createSeconds)).toEqual([180]);
  expect(await page.evaluate(() => window.__v4voice.noteIds)).toHaveLength(1);
});

test('S-25 B4 the coach is told why it stopped, exactly once: "Reached 180 seconds. We used what was said."', async ({ page }) => {
  await recordFor(page, 180);
  await expect.poll(() => page.evaluate(() => window.__v4voice.draftNotes.length)).toBeGreaterThan(0); // let the upload and draft settle first
  // While the draft is still opening the sentence can briefly be on screen twice; once settled the coach must see exactly one notice.
  await expect(page.getByText('Reached 180 seconds. We used what was said.', { exact: false })).toHaveCount(1);
  await expect(page.getByText('Reached 180 seconds. We used what was said.', { exact: false })).toBeVisible();
});
