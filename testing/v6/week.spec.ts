// V6-SCR-06 Your week, compared with the locked prototype, and its rules. V6-ACT-27, V6-R-12.
import { expect, test } from '@playwright/test';
import { SUBJECTS, atStepThree, button, compare, fillWeek, protoScreen, toReview, write } from './week-support';

for (const who of SUBJECTS) test(`${who.id}: matches V6`, async ({ page, browser }, info) => {
  await toReview(page, who); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 10_000 }); // "Added", from the form before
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
  await fillWeek(page, 'Sat 10am Clay');
  await expect(page.getByText('Art', { exact: true })).toBeVisible(); await expect(page.getByText('Clay', { exact: true })).toBeVisible();
});
test('two classes said in one sentence are two, and what had no hour or no day is said before they are saved (QA-DEF-14402)', async ({ page }, info) => {
  await atStepThree(page); await write(page, 'I teach beginners on Monday and Wednesday at 4 pm and advanced on Saturday at 10 am and clay on Sunday. Toddlers at 9 am');
  for (const text of ['Beginners', 'Mon · Wed · 4 PM', 'Advanced', 'Sat · 10 AM', 'Clay', 'Sun · No time yet', 'Add a time', 'Toddlers', 'No days yet · 9 AM', 'Add days']) await expect(page.getByText(text, { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('two-classes.png') });
});
test('a word about the day or the hour that is not known is asked about before it is saved (QA-DEF-14464, 14468)', async ({ page }, info) => {
  await atStepThree(page); await write(page, 'Music Friday half past 5 pm. Art alternate Mondays 4 pm. Dance every day 6 pm bar Sunday');
  for (const text of ['Music', 'Fri · 5:30 PM', 'Art alternate', 'We guessed the days', 'Dance bar', 'Sun · No time yet', 'Add a time']) await expect(page.getByText(text, { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('asked.png') }); await button(page, 'Art alternate is right').click(); await expect(page.getByText('We guessed the days', { exact: true })).toHaveCount(0); await expect(button(page, 'Complete 1 class to continue')).toBeVisible();
});
