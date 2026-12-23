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
