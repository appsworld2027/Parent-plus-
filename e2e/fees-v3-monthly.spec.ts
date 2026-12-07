// Fees V3 parity, Monthly invoices (BUILD_LIST item 11). Fictional data only.
import { expect, test } from '@playwright/test';
import { CUR, NEXT, openFees, rowOf } from './support/feesV3';

test('FV3-11 monthly invoices: month chips, "N invoice(s) · total", one Create button; created invoices show in Fees; a second visit is empty', async ({ page }) => {
  await openFees(page, []);
  await page.getByRole('button', { name: 'Create monthly invoices', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Monthly invoices', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Due date (YYYY-MM-DD)' })).toHaveCount(0);
  // QA-PC-007 (PROVISIONAL, 7 Dec; v4 10.2-F1 shows the current month selected): opens on the month Fees was showing.
  await expect(page.getByRole('button', { name: CUR.label, exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: NEXT.label, exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('monthly-summary')).toHaveText('1 invoice · ₹2,500');
  await expect(page.getByText('Fictional Ria (Fictional Clay Class) ₹2,500', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Create these invoices', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Invoice created.');
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: CUR.label, exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(rowOf(page, 'Fictional Ria')).toBeVisible();
  expect(await page.evaluate(() => window.__feeFixture.invoices.length)).toBe(1);
  await page.getByRole('button', { name: 'Create monthly invoices', exact: true }).click();
  await page.getByRole('button', { name: CUR.label, exact: true }).click();
  await expect(page.getByText('Everyone enrolled already has an invoice.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create these invoices', exact: true })).toHaveCount(0);
});

test('FV3-11f a failed save creates nothing, says so, and offers the exact retry', async ({ page }) => {
  await openFees(page, []);
  await page.getByRole('button', { name: 'Create monthly invoices', exact: true }).click();
  await page.getByRole('button', { name: CUR.label, exact: true }).click();
  await page.getByRole('button', { name: 'Create these invoices', exact: true }).click();
  await page.evaluate(() => { window.__feeFixture.failWrite = true; });
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('could not be confirmed');
  await expect(page.getByRole('button', { name: 'Retry pending fee save', exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.__feeFixture.invoices.length)).toBe(0);
  await page.evaluate(() => { window.__feeFixture.failWrite = false; });
  await page.getByRole('button', { name: 'Retry pending fee save', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Invoice created.');
  expect(await page.evaluate(() => window.__feeFixture.invoices.length)).toBe(1);
});
