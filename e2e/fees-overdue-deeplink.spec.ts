// QA-PC-006/008 (PROVISIONAL, 7 Dec): "N fees overdue" on Today opens Fees with the Overdue filter selected; the Fees tab
// itself still opens on All. Fictional data only.
import { expect, test } from '@playwright/test';
import { login } from './support/backend';
import { feesBackend } from './support/feesBackend';
import { PREV, RIA_ENROLMENT, seed } from './support/feesV3';

test('QA-PC-006 Needs you fees item opens Fees on "Overdue · all months"; the Fees tab opens on All', async ({ page }) => {
  await feesBackend(page); await login(page);
  await seed(page, [{ name: 'Fictional Ria', due: `${PREV.month}-10`, month: PREV.month, enrolment: RIA_ENROLMENT }]);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: /^1 fee overdue/ }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Overdue · all months', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Open invoice for Fictional Ria', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
