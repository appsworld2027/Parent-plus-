// P280 round 2. R2-1: a typed week is never lost, and nothing is called ready before it is saved. R2-5: no page with an unnamed coach.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, toReview, atStepThree } from './week-support';

const breaking = (page: Page, path: string) => page.addInitScript(path => { const w = window as any, inner = w.fetch;
  w.fetch = (i: any, o: any) => String(i?.url ?? i).includes(path) && !sessionStorage.getItem('__mended')
    ? Promise.resolve(new Response(JSON.stringify({ message: 'Fictional outage' }), { status: 503, headers: { 'Content-Type': 'application/json' } })) : inner(i, o); }, path);

test('a week that could not be saved is not called ready, is still there after reopening, and saves on the next try', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon 4pm Art, Tue 5pm Clay');
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = (i: any, o: any) => String(i?.url ?? i).includes('/rpc/save_class_session')
    ? Promise.resolve(new Response('{"message":"Fictional outage"}', { status: 503, headers: { 'Content-Type': 'application/json' } })) : inner(i, o); });
  await button(page, 'Confirm my week').click();
  await expect(page.getByText('We couldn’t save your week', { exact: true })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(3500); // the button used to appear at three seconds whatever had happened
  await expect(page.getByRole('button', { name: /^Your profile is ready/ })).toHaveCount(0);
  await expect(button(page, 'Try again')).toBeVisible(); await expect(button(page, 'I’ll add this later')).toBeVisible();
  await page.reload(); // the line is back
  await expect(page.getByTestId('v6-b_review')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Art', { exact: true })).toBeVisible(); await expect(page.getByText('Clay', { exact: true })).toBeVisible();
  await button(page, 'Confirm my week').click();
  await page.getByRole('button', { name: /^Your profile is ready/ }).click({ timeout: 10_000 });
  await expect(page.getByTestId('v6-profprev')).toBeVisible(); await page.waitForTimeout(500); // the app gives its browser entry back about 0.15 s after the tap; a reload inside that moment is stopped by the browser
  await page.reload(); await page.waitForTimeout(2500); await expect(page.getByTestId('v6-b_review')).toHaveCount(0);
  expect(await page.evaluate(() => [localStorage, sessionStorage].map(s => s.getItem('pp.v6.week.v1')))).toEqual([null, null]);
});
test('a profile that cannot be read shows the error state, never an unnamed coach', async ({ page }) => {
  await atStepThree(page);
  // Registered after the fixtures, so it answers before them; the signed-in coach opens the app again.
  await breaking(page, '/coach_profile'); await page.reload();
  await expect(page.getByTestId('v6-error')).toBeVisible({ timeout: 25_000 }); // the app itself tries for about 14 s before it says so
  await expect(page.getByText('/coach/-', { exact: false })).toHaveCount(0);
  await page.evaluate(() => sessionStorage.setItem('__mended', '1')); await button(page, 'Try again').click();
  await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
});
