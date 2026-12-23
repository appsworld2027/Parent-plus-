// V6-SCR-23, route `cancel` (Change a class): V6 reaches it by a direct link only (?v6change). All three of its states compared with the locked prototype; V6-R-20, V6-R-21.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SUBJECTS, fits, open, press, same, toClasses, v6At } from './classesFixture';

/** Opens Classes, does `first` there, then follows the direct link. */
async function toChange(page: Page, first?: () => Promise<void>) {
  await toClasses(page); await first?.(); await press(page, /^Today/, 'today').catch(async () => { await page.getByRole('tab', { name: /^Today/ }).click(); });
  await page.evaluate(() => history.replaceState(null, '', '?v6change')); await page.getByRole('button', { name: /^Classes/ }).or(page.getByRole('tab', { name: /^Classes/ })).last().click();
  await expect(page.getByTestId('v6-cancel')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0);
}
for (const [subject, key] of SUBJECTS) {
  test(`matches V6 with no class chosen, ${subject}`, async ({ page, browser }, info) => { await open(page, { subject }); await toChange(page); await same(page, await v6At(browser, 'cancel', key), 'cancel', info); });
  test(`matches V6 with a class chosen, ${subject}`, async ({ page, browser }, info) => { await open(page, { subject }); await toChange(page, () => press(page, /, Beginners,/)); await same(page, await v6At(browser, 'cancel', key, `selCls='Mon|4 PM|Beginners'`), 'cancel', info); });
}
test('matches V6 on a day with no class: nothing to cancel or move, only + Add a class', async ({ page, browser }, info) => { await open(page); await toChange(page, () => press(page, /^Tue 22/)); await same(page, await v6At(browser, 'cancel', 'drawing', `selDay='Tue'`), 'cancel', info); });
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { size }); await toChange(page, () => press(page, /, Intermediate,/)); await fits(page, 'cancel', width); });
