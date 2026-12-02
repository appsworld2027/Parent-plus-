// Fees V3 parity, list (BUILD_LIST items 1-7). Pure rules: tests/fees-v3.test.ts. Fictional data only.
import { expect, test } from '@playwright/test';
import { addDays, CUR, MONTH, NEXT, openFees, PREV, rowOf } from './support/feesV3';

test('FV3-01 month chips replace the billing-month field; choosing one loads that month', async ({ page }) => {
  await openFees(page);
  await expect(page.getByRole('textbox', { name: 'Billing month (YYYY-MM)' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Show month', exact: true })).toHaveCount(0);
  for (const chip of [PREV, CUR, NEXT]) await expect(page.getByRole('button', { name: chip.label, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: CUR.label, exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(rowOf(page, 'Fictional Aarav')).toBeVisible();
  await page.getByRole('button', { name: NEXT.label, exact: true }).click();
  await expect(page.getByRole('button', { name: NEXT.label, exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(rowOf(page, 'Fictional Aarav')).toHaveCount(0);
  await expect(page.getByText('No invoices here.', { exact: true })).toBeVisible();
});

test('FV3-02 headline shows collected of total, a progress bar and the Due / Overdue line', async ({ page }) => {
  await openFees(page);
  await expect(page.getByTestId('fee-collected')).toHaveText('₹3,500');
  await expect(page.getByTestId('fee-total')).toHaveText('of ₹10,000');
  await expect(page.getByTestId('fee-progress')).toHaveAttribute('aria-valuenow', '35');
  await expect(page.getByTestId('fee-due-overdue')).toHaveText('Due ₹2,500 · Overdue (this month) ₹4,000');
});

test('FV3-03 each student row shows avatar initial, "batch · month · amount", balance when part paid, and a status chip; tapping opens the invoice', async ({ page }) => {
  await openFees(page);
  const ria = rowOf(page, 'Fictional Ria'), vihaan = rowOf(page, 'Fictional Vihaan');
  await expect(ria).toContainText(`Clay Juniors · ${MONTH} · ₹2,500`); await expect(ria.getByTestId('fee-chip')).toHaveText('Paid');
  await expect(ria.getByTestId('fee-avatar')).toHaveText('F');
  await expect(rowOf(page, 'Fictional Aarav').getByTestId('fee-chip')).toHaveText('Overdue');
  await expect(rowOf(page, 'Fictional Kiara').getByTestId('fee-chip')).toHaveText('Due');
  await expect(vihaan).toContainText('balance ₹1,500'); await expect(vihaan.getByTestId('fee-chip')).toHaveText('Overdue');
  await expect(ria).not.toContainText('balance');
  await ria.click();
  await expect(page.getByRole('heading', { name: `Fictional Ria · ${MONTH}`, exact: true })).toBeVisible();
});

test('FV3-04 filter chips All / Overdue · all months / Due / Paid / Voided; Overdue spans months (K3)', async ({ page }) => {
  await openFees(page);
  for (const label of ['All', 'Overdue · all months', 'Due', 'Paid', 'Voided']) await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('fee-row')).toHaveCount(5); // five this month, last month's debt is not in All
  await page.getByRole('button', { name: 'Paid', exact: true }).click();
  await expect(page.getByTestId('fee-row')).toHaveCount(1); await expect(rowOf(page, 'Fictional Ria')).toBeVisible();
  await page.getByRole('button', { name: 'Due', exact: true }).click();
  await expect(page.getByTestId('fee-row')).toHaveCount(1); await expect(rowOf(page, 'Fictional Kiara')).toBeVisible();
  await page.getByRole('button', { name: 'Voided', exact: true }).click();
  await expect(page.getByTestId('fee-row')).toHaveCount(1); await expect(rowOf(page, 'Fictional Myra').getByTestId('fee-chip')).toHaveText('Voided');
  await page.getByRole('button', { name: 'Overdue · all months', exact: true }).click();
  await expect(page.getByTestId('fee-row')).toHaveCount(3);
  await expect(rowOf(page, 'Fictional Old Debt')).toBeVisible();
});

test('FV3-05 "Review all overdue follow-ups" applies the Overdue filter', async ({ page }) => {
  await openFees(page);
  await page.getByRole('button', { name: 'Review all overdue follow-ups', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Overdue · all months', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('fee-row')).toHaveCount(3);
});

test('FV3-06/07 subtitle, helper cards gone from the top, bottom row has Create monthly invoices and Fee plan', async ({ page }) => {
  await openFees(page);
  await expect(page.getByText('A record of money received outside the app. Coach Plus takes no payment.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Fee plan helper', exact: true })).toHaveCount(0);
  await expect(page.getByText('FEES, WITH A CLEAR RECORD', { exact: true })).toHaveCount(0);
  const heading = await page.getByRole('heading', { name: 'Fees', exact: true }).boundingBox();
  const chips = await page.getByRole('button', { name: CUR.label, exact: true }).boundingBox();
  expect(heading!.y).toBeLessThan(chips!.y);
  const create = await page.getByRole('button', { name: 'Create monthly invoices', exact: true }).boundingBox();
  const lastRow = await page.getByTestId('fee-row').last().boundingBox();
  expect(create!.y).toBeGreaterThan(lastRow!.y);
  await page.getByRole('button', { name: 'Fee plan', exact: true }).click();
  await expect(page.getByTestId('fee-plan-error')).toHaveText('Enter an amount to see the proposal.');
});

test('FV3-03e empty and failure states: no invoices, and a failed read says so instead of showing an empty list', async ({ page }) => {
  await openFees(page, []);
  await expect(page.getByText('No invoices here.', { exact: true })).toBeVisible();
  await expect(page.getByTestId('fee-collected')).toHaveText('₹0');
  await expect(page.getByTestId('fee-progress')).toHaveAttribute('aria-valuenow', '0');
  await page.evaluate(() => { window.__feeFixture.failRead = true; });
  await page.getByRole('button', { name: 'Refresh fees', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Fees could not be loaded');
});
