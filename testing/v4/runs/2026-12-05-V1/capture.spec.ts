import { expect, test } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { backend, login } from '../../../../e2e/support/backend';
// Captures app Today (fictional fixtures) and prototype v4 Today at 412x915 @2x into ./screens.
const shots = path.join(__dirname, 'screens');
test('V1 app Today', async ({ page }) => {
  // P70: clock pinned at 10:00 India time so the shot is the same whenever it is taken (the fixture class is at 16:00 that day).
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${day}T10:00:00+05:30`));
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(shots, 'app-today.png') });
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(shots, 'app-more.png') });
});
test('V1 prototype v4 Today and more', async ({ page }) => {
  const f = path.resolve(__dirname, '../../../../docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html');
  await page.goto(pathToFileURL(f).href);
  await page.waitForSelector('#phone');
  // `A` is a top-level const in the prototype (not a window property), so call it in the page's global scope; this opens Today, not "All journeys".
  await page.evaluate('A.freego()');
  await expect(page.locator('#phone')).toContainText('Speak your feedback');
  await page.waitForTimeout(500);
  await page.locator('#phone').screenshot({ path: path.join(shots, 'v4-today.png') });
  await page.locator('#phone [aria-label="Menu"]').click();
  await page.waitForTimeout(500);
  await page.locator('#phone').screenshot({ path: path.join(shots, 'v4-more.png') });
});
