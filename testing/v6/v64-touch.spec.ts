// Every control that is new with V6.4 answers a finger in 44 by 44 (V6-R-61, 62 and the accessibility rules; F4 of the review of 975c411e5). What is drawn keeps V6's size; only the area that answers is larger. Fictional data.
import { expect, test, type Locator } from '@playwright/test';
import { SUBJECTS, atStepThree, button, byHand, pickTime, sheet, timeBox, toReview, write } from './week-support';
import { reach } from './reach';

test.use({ permissions: ['microphone', 'camera'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } });
/** Each control under `root` that answers in less, and each whose own drawing answers for a neighbour. Two rows of V6 have no 44 to give, and there a control has to answer in its whole share, with no dead gap: seven days beside each other on a phone 320 wide, and chips in rows 36.5 apart (access.touch-focus.spec.ts). */
async function small(root: Locator) {
  const out: string[] = []; let n = 0;
  for (const c of await root.locator('button,select,input,textarea,a[href],[role=button],[role=radio],[role=checkbox]').all()) {
    if (!await c.isVisible()) continue; n++;
    const least = await c.evaluate(e => { const r = e.getBoundingClientRect(), days = e.closest('[role=group][aria-label=Days]')?.getBoundingClientRect(); const rows = [...document.querySelectorAll('button,[role=button],[role=radio]')].filter(x => x !== e).map(x => x.getBoundingClientRect()).filter(q => q.left < r.right && q.right > r.left && Math.abs(q.height - r.height) < 1).map(q => q.top - r.top); const up = Math.min(...rows.map(d => -d).filter(d => d > 1)), down = Math.min(...rows.filter(d => d > 1)); return { w: days ? Math.min(44, (days.width + 4) / 7 - 1) : 44, h: up < 44 && down < 44 ? (up + down) / 2 - 1 : 44 }; });
    const r = await reach(c), name = await c.evaluate(e => (e.getAttribute('aria-label') || e.textContent || '').slice(0, 40)); if (r.w < least.w || r.h < least.h) out.push(`${name}: ${r.w} by ${r.h}`);
    const taken = await c.evaluate(e => { const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2; return [[x, b.y + 1.5], [x, b.bottom - 1.5], [b.x + 1.5, y], [b.right - 1.5, y]].some(([px, py]) => { const at = document.elementFromPoint(px, py); return !!at && !e.contains(at) && !!at.closest('button,[role=button],select,input'); }); }); if (taken) out.push(`${name}: a neighbour takes its edge`);
  }
  expect(n).toBeGreaterThan(0); return out;
}
for (const width of [320, 390]) test.describe(`${width} wide`, () => {
  test.use({ viewport: { width, height: 812 } });
  test('the sheet: speaking, photo, writing, checking, editing, leaving', async ({ page }) => {
    test.setTimeout(150_000); const is = async (name: string) => expect.soft(await small(sheet(page)), name).toEqual([]);
    await atStepThree(page, SUBJECTS[0], { transcript: 'See you soon' }); expect.soft(await small(page.getByTestId('v6-b_schedule')), 'the four ways').toEqual([]);
    await button(page, 'Tap to speak').click(); await expect(button(page, 'Done speaking')).toBeEnabled(); await is('voice'); await page.waitForTimeout(800); await button(page, 'Done speaking').click(); await expect(button(page, 'Say it again')).toBeVisible({ timeout: 8000 }); await is('no class found'); await button(page, 'Close').click();
    await button(page, '📷 Photo').click(); await button(page, 'Tap to open the camera').click(); await expect(button(page, 'Take photo')).toBeEnabled(); await is('photo'); await button(page, 'Take photo').click(); await expect(button(page, 'Use this photo')).toBeVisible(); await is('photo taken'); await button(page, 'Close').click();
    await write(page, 'Beginners Monday and Wednesday at 5. Advanced 6 pm. Clay on Sunday'); await is('check'); await button(page, 'Edit Beginners').click(); await is('edit'); await timeBox(page).click(); await expect(page.getByRole('group', { name: 'Pick a time', exact: true })).toBeVisible(); await is('edit, the time'); await page.getByLabel('Class name', { exact: true }).click(); await button(page, 'Done').click(); await button(page, 'Close').click(); await is('leave');
  });
  test('Manual with the time row and the clash, Your week', async ({ page }) => {
    test.setTimeout(90_000); await atStepThree(page); await button(page, '✋ Manual').click(); const form = page.getByTestId('v6-b_schedule'); await byHand(page, ['Mon', 'Wed'], '4 PM', 'Art'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 10_000 });
    await button(page, 'Mon').click(); await timeBox(page).click(); expect.soft(await small(form), 'the time').toEqual([]); await timeBox(page).click(); await pickTime(page, '4:30 PM'); await page.getByLabel('Class name', { exact: true }).fill('Clay'); expect.soft(await small(form), 'the same time').toEqual([]);
    await button(page, 'See my classes on Mon').click(); expect.soft(await small(form), 'the day open').toEqual([]); await button(page, 'Add anyway').click(); await page.waitForTimeout(500); await button(page, 'Preview my week').click(); expect.soft(await small(page.getByTestId('v6-b_review')), 'Your week').toEqual([]);
  });
  test('Building, the page, Help and Make it yours', async ({ page }) => {
    test.setTimeout(120_000); await toReview(page, SUBJECTS[0], 'Mon 4pm Beginners'); await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 }); expect.soft(await small(page.getByTestId('v6-build')), 'Building').toEqual([]);
    await button(page, 'Your profile is ready →').click(); await expect(page.getByTestId('v6-profprev')).toBeVisible(); expect.soft(await small(page.getByTestId('v6-profprev')), 'the page').toEqual([]);
    await button(page, 'Help').click(); await expect(page.getByTestId('v6-help')).toBeVisible(); expect.soft(await small(page.getByTestId('v6-help')), 'Help').toEqual([]); await button(page, 'Close help').click();
    await button(page, 'Edit my profile look').click(); const look = page.getByTestId('v6-personalise'); await expect(look).toBeVisible(); expect.soft(await small(look), 'Make it yours').toEqual([]);
  });
});
test('a tap just above and below the smaller boxes of the edit step reaches them', async ({ page }) => {
  await atStepThree(page); await write(page, 'Beginners Monday and Wednesday at 5'); await button(page, 'Edit Beginners').click(); const name = page.getByLabel('Class name', { exact: true }), row = page.getByRole('group', { name: 'Pick a time', exact: true });
  for (const side of [-1, 1]) { await button(page, 'Done').focus(); const b = (await name.boundingBox())!; await page.mouse.click(b.x + 40, side < 0 ? b.y - 1 : b.y + b.height + 1); await expect(name).toBeFocused();
    const t = (await timeBox(page).boundingBox())!, at = [t.x + 40, side < 0 ? t.y - 1 : t.y + t.height + 1] as const; await page.mouse.click(...at); await expect(row).toBeVisible(); await page.mouse.click(...at); await expect(row).toHaveCount(0); }
});
