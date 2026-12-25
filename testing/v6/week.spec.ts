// V6-SCR-06 Your week, compared with the locked prototype, and its rules. V6-ACT-27, V6-R-12.
import { expect, test } from '@playwright/test';
import { SUBJECTS, button, compare, protoScreen, toReview } from './week-support';

for (const who of SUBJECTS) test(`${who.id}: matches V6`, async ({ page, browser }, info) => {
  await toReview(page, who);
  expect(await compare(page, await protoScreen(browser, who, 'b_review'), 'v6-b_review', n => info.outputPath(n))).toEqual([]);
});
test('Remove takes the whole class, and an empty week cannot be confirmed', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon Wed 4pm Art, Tue 5pm Clay');
  await button(page, 'Remove Art').click(); await expect(page.getByText('Art', { exact: true })).toHaveCount(0); await expect(page.getByText('Clay', { exact: true })).toBeVisible();
  await button(page, 'Remove Clay').click(); await expect(page.getByText('No classes yet', { exact: true })).toBeVisible();
  await expect(button(page, 'Confirm my week')).toBeDisabled();
});
test('+ Add a class goes back to the four ways and keeps what is there', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon 4pm Art'); await button(page, '+ Add a class').click();
  await button(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('Sat 10am Clay'); await button(page, 'Read my schedule').click();
  await expect(page.getByText('Art', { exact: true })).toBeVisible(); await expect(page.getByText('Clay', { exact: true })).toBeVisible();
});
test('two classes said in one sentence are two, and what had no hour or no day is said before Confirm (QA-DEF-14402)', async ({ page }, info) => {
  await toReview(page, SUBJECTS[0], 'I teach beginners on Monday and Wednesday at 4 pm and advanced on Saturday at 10 am and clay on Sunday. Toddlers at 9 am');
  for (const text of ['Beginners', 'Mon · Wed · 4 PM', 'Advanced', 'Sat · 10 AM', 'No time was given for Clay. Add it with its time.', 'No day was given for Toddlers. Add it with its day.']) await expect(page.getByText(text, { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('two-classes.png') });
});
test('a word about the day or the hour that is not known is asked about before Confirm (QA-DEF-14464, 14468)', async ({ page }, info) => {
  await toReview(page, SUBJECTS[0], 'Music Friday half past 5 pm. Art alternate Mondays 4 pm. Dance every day 6 pm bar Sunday');
  for (const text of ['Music', 'Fri · 5:30 PM', 'We did not understand “alternate” for Art alternate. Check the day and time.', 'We did not understand “Sunday” for Dance bar. Check the day and time.']) await expect(page.getByText(text, { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('asked.png') }); await button(page, 'Remove Art alternate').click(); await expect(page.getByText('“alternate”', { exact: false })).toHaveCount(0);
});
