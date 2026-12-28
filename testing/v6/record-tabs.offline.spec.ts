// One coach, two tabs, and an unfinished recording: it belongs to the tab that has it open. "offline" in the name: such files run on GitHub with the shared sign-in too, as on the preview. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, openToday } from './w6-support';
import { PHONE, kept, later, openRecord, sheet, watch } from './record-support';

test.use(PHONE);
const check = (page: Page) => page.getByTestId('v6-check'), recording = (page: Page) => page.getByText('● Recording on this device');
/** Two windows of the same coach, side by side: both can be seen, so the first one goes on recording. */
const SHARED = process.env.V6_SHARED_SIGN_IN === '1'; // there the second tab is signed in by itself and shows no form (as in two-tabs.offline.spec.ts)
const beside = async (page: Page) => { const b = await page.context().newPage(); await watch(b); b.setDefaultTimeout(SHARED ? 3_000 : 0); await openToday(b, SUBJECTS[0]).catch(e => { if (!SHARED) throw e; }); b.setDefaultTimeout(0); await expect(b.getByTestId('v6-bottombar')).toBeVisible(); return b; };
const recordingIn = async (page: Page) => { await openRecord(page); await button(page, /^Record audio/).click(); await button(page, 'Start recording').click(); await expect(recording(page)).toBeVisible(); await later(page, 7); await expect.poll(async () => (await kept(page)).length, { timeout: 9_000 }).toBe(1); };
test('a recording under way is not offered in a second tab, and what is done there does not touch it', async ({ page }) => {
  test.setTimeout(60_000); await watch(page); await openToday(page, SUBJECTS[0]); await recordingIn(page);
  const b = await beside(page); await openRecord(b); await expect(button(b, /^Record audio/)).toBeVisible(); await expect(recording(page)).toBeVisible();
  // One recorded and thrown away in the second tab leaves the first one's alone.
  await button(b, /^Record audio/).click(); await button(b, 'Start recording').click(); await expect(recording(b)).toBeVisible(); await b.waitForTimeout(600); await button(b, 'Close').click(); await button(b, 'Discard').click(); await expect(sheet(b)).toHaveCount(0);
  expect((await kept(page)).map(r => r.kind)).toEqual(['draft']); await button(page, 'Stop and review').click(); await expect(check(page)).toBeVisible();
});
test('the first tab is closed while it records: the second tab is offered the sound', async ({ page }) => {
  test.setTimeout(60_000); await watch(page); await openToday(page, SUBJECTS[0]); const b = await beside(page); await recordingIn(b);
  await openRecord(page); await expect(button(page, /^Record audio/)).toBeVisible(); await button(page, 'Close').click(); await b.close(); await openRecord(page); await expect(page.getByText(/unfinished recording/i).first()).toBeVisible();
});
