// QA-DEF-14990 and 15001 through the real screens: the first week is refused, put aside, and the app is opened again. Today still asks for the week, Classes says that it is not finished, and from there it can be saved. Fictional data.
import { expect, test } from '@playwright/test';
import { SUBJECTS, button, toReview } from './week-support';

test('refused, put aside, opened again: Today asks for the week, Classes shows it as not finished, and it is saved from there', async ({ page }) => {
  test.setTimeout(90_000); await toReview(page, SUBJECTS[0], 'Mon 4pm Clay');
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.__refuse = true; w.fetch = async (i: any, x: any) => (w.__refuse && /save_class_session/.test(String(i?.url ?? i)) ? new Response('{"message":"no"}', { status: 500 }) : inner(i, x)); });
  await button(page, 'Confirm my week').click(); await button(page, 'I’ll add this later').click({ timeout: 15_000 }); await expect(page.getByTestId('v6-today')).toBeVisible();
  await page.reload(); const today = page.getByTestId('v6-today'); await expect(today).toBeVisible({ timeout: 15_000 }); await expect(today.getByRole('button', { name: /Tell us when you teach/ })).toBeVisible(); await expect(today.getByText('Your classes are ready', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: /^Classes/ }).or(page.getByRole('button', { name: /^Classes/ })).last().click(); const waits = page.getByTestId('v6-classes').getByRole('button', { name: /Not finished yet/ }); await expect(waits).toBeVisible(); await expect(waits).toContainText('Clay');
  await waits.click(); await expect(page.getByTestId('v6-b_review')).toBeVisible(); await expect(page.getByTestId('v6-b_review').getByText('Clay', { exact: true })).toBeVisible();
  await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 });
});
