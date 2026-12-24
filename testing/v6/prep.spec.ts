// V6-SCR-17, route `prep`: compared with the locked prototype (V6-FIX-08 the help card's words keep off its edge, V6-FIX-09 one way of writing hours); "saveplan".
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SUBJECTS, draftNotice, fits, lesson, open, press, rewrite, same, sent, toClass, v6At, week } from './classesFixture';

const toPrep = async (page: Page) => { await toClass(page); await page.getByText('Make it your own', { exact: true }).click(); await expect(page.getByTestId('v6-prep')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0); };
for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  await open(page, { subject }); await toPrep(page); const v6 = await v6At(browser, 'prep', key), { idea } = await lesson(subject);
  await rewrite(v6, [['.pt small', 0, 'Mon · 4 – 5 PM'], ['.art .m', 0, idea.title]]);
  await v6.evaluate(() => { const words = document.querySelector<HTMLElement>('#p1 .art .nx')!; words.style.padding = '15px'; });
  await draftNotice(v6, subject, '.scr>button.c'); await same(page, v6, 'prep', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { size }); await toPrep(page); await fits(page, 'prep', width); });
test('my plan is saved for this class, is there when I come back, and shows on the plan', async ({ page }) => {
  await open(page); await toPrep(page); await page.getByLabel('Your plan', { exact: true }).fill('Leaf rubbings outside'); await press(page, 'Save my plan'); await expect(page.getByText('Plan saved. It’s yours')).toBeVisible();
  const [save] = await sent(page, 'save_session_plan'); expect([save.session, save.batch, save.plan.own, save.plan.stages.length]).toEqual(['mon1', 'b1', 'Leaf rubbings outside', 4]);
  await press(page, 'Back', 'class'); await page.getByText('Make it your own', { exact: true }).click(); await expect(page.getByLabel('Your plan', { exact: true })).toHaveValue('Leaf rubbings outside');
  await press(page, 'Back', 'class'); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByText('Leaf rubbings outside', { exact: true })).toBeVisible();
});
test('an empty box is not called a saved plan; words taken away are said to be gone (QA-DEF-13371)', async ({ page }) => {
  await open(page); await toPrep(page); await press(page, 'Save my plan'); await expect(page.getByText('Write your plan first', { exact: true })).toBeVisible(); expect(await sent(page, 'save_session_plan')).toEqual([]);
  const box = page.getByLabel('Your plan', { exact: true }); await box.fill('Leaf rubbings'); await press(page, 'Save my plan'); await expect(page.getByText('Plan saved. It’s yours')).toBeVisible();
  await box.fill('  '); await press(page, 'Save my plan'); await expect(page.getByText('Your words are gone. The ready plan stays', { exact: true })).toBeVisible(); expect((await sent(page, 'save_session_plan')).map(a => a.plan.own)).toEqual(['Leaf rubbings', '']);
});
test('leaving with unsaved words asks first; a failed save keeps them', async ({ page }) => {
  await open(page, { refuse: { save_session_plan: 'P0001' } }); await toPrep(page); await page.getByLabel('Your plan', { exact: true }).fill('Leaf rubbings'); await press(page, 'Save my plan'); await expect(page.getByText(/That did not save/)).toBeVisible();
  await press(page, 'Back'); await expect(page.getByText('Leave without saving?')).toBeVisible(); await press(page, 'Keep editing'); await expect(page.getByLabel('Your plan', { exact: true })).toHaveValue('Leaf rubbings');
});
test('a swimming coach reads here too why the help is general; a drawing coach does not (QA-DEF-13513)', async ({ page, browser }) => {
  await open(page, { subject: 'swimming', data: week() }); await toPrep(page); await expect(page.getByTestId('v6-prep').getByText('Your swimming course is still being checked. Until then you see general lessons.', { exact: true })).toBeVisible(); await fits(page, 'prep', 390);
  const other = await browser.newPage(); await open(other); await toPrep(other); await expect(other.getByText(/still being checked/)).toHaveCount(0); await other.close();
});
