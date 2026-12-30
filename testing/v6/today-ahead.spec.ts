// Home's facts are asked while the gate still asks (src/v6/today/ahead.ts). What was saved between the gate and Home must be on Home (P420 on #965). The published build, because there a quick coach is on Home within the seconds the answer counts. Fictional data.
import { expect } from '@playwright/test';
import { test } from './productionSite';
import { SUBJECTS, button, toReview } from './week-support';

test('a kept week is confirmed right after opening: Home shows its classes and does not ask for a week again', async ({ page }) => {
  test.setTimeout(60_000); await toReview(page, SUBJECTS[0], 'Mon 4pm Clay'); await expect(page.locator('html[data-parts="here"]')).toHaveCount(1, { timeout: 20_000 }); await page.reload(); await expect(page.getByTestId('v6-b_review')).toBeVisible();
  await button(page, 'Confirm my week').click(); await button(page, 'Your profile is ready →').click({ timeout: 20_000 }); await expect(page.getByTestId('v6-profprev')).toBeVisible(); await button(page, 'Looks good').last().click();
  const today = page.getByTestId('v6-today'); await expect(today).toBeVisible(); expect(await page.evaluate(() => (window as any).__v6.saves.length)).toBeGreaterThan(0);
  await expect(today).toContainText('Your classes are ready'); await expect(today.getByRole('button', { name: /Tell us when you teach/ })).toHaveCount(0);
});
