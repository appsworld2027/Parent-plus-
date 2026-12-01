// Fees V3 parity, invoice (BUILD_LIST items 8-10). Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { addDays, openFees, rowOf, SHORT, MONTH, TODAY } from './support/feesV3';

async function openInvoice(page: Page, name: string) { await rowOf(page, name).click(); await expect(page.getByRole('heading', { name: new RegExp(`^${name} · `) })).toBeVisible(); }

test('FV3-08 invoice header: "Student · YYYY-MM", batch · amount fixed · due day, Paid / Balance chips', async ({ page }) => {
  await openFees(page);
  await openInvoice(page, 'Fictional Vihaan');
  await expect(page.getByRole('heading', { name: `Fictional Vihaan · ${MONTH}`, exact: true })).toBeVisible();
  const d = new Date(`${addDays(TODAY, -1)}T00:00:00Z`);
  const due = `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]} ${d.getUTCDate()} ${SHORT[d.getUTCMonth()]}`;
  await expect(page.getByText(`Clay Juniors · amount fixed at ₹2,500 · due ${due}`, { exact: true })).toBeVisible();
  await expect(page.getByText('Balance ₹1,500', { exact: true })).toBeVisible();
  await expect(page.getByText('Overdue', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Back to fees', exact: true }).first().click();
  await openInvoice(page, 'Fictional Ria');
  await expect(page.getByText('Balance ₹0', { exact: true })).toBeVisible();
  await expect(page.getByText('Paid', { exact: true }).first()).toBeVisible();
});

test('FV3-09 receipts list shows amount, date and "UPI (outside app)"; Reverse needs a reason and keeps the original', async ({ page }) => {
  await openFees(page);
  await openInvoice(page, 'Fictional Vihaan');
  const receipt = page.getByTestId('fee-receipt');
  await expect(receipt).toHaveCount(1);
  await expect(receipt).toContainText('₹1,000'); await expect(receipt).toContainText('2026-11-03 · UPI (outside app)');
  await expect(page.getByRole('button', { name: /Correct manual record/ })).toHaveCount(0);
  await receipt.getByRole('button', { name: 'Reverse', exact: true }).click();
  await page.getByRole('button', { name: 'Review correction', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Enter a correction reason');
  await page.getByRole('textbox', { name: 'Reason (required)', exact: true }).fill('Fictional wrong receipt');
  await page.getByRole('button', { name: 'Review correction', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByTestId('fee-receipt')).toContainText('Reversed');
  await expect(page.getByTestId('fee-receipt')).toContainText('Reason: Fictional wrong receipt');
  await expect(page.getByText('Balance ₹2,500', { exact: true })).toBeVisible();
});

test('FV3-10 corrections: void needs reversed receipts; dispute open and resolve; preview receipt', async ({ page }) => {
  await openFees(page);
  await openInvoice(page, 'Fictional Vihaan');
  await expect(page.getByRole('heading', { name: 'Corrections', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Void invoice', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Reverse every receipt before voiding.');
  await page.getByRole('button', { name: 'Open dispute', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('A reason is required');
  await page.getByRole('textbox', { name: 'Reason (required)', exact: true }).fill('Fictional parent says paid in cash');
  await page.getByRole('button', { name: 'Open dispute', exact: true }).click();
  await expect(page.getByText('Dispute Open', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resolve dispute', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Preview receipt to this family', exact: true }).click();
  await expect(page.getByText(/Amount received: ₹1,000/)).toBeVisible();
  await page.getByRole('button', { name: 'Back to fees', exact: true }).first().click();
  await expect(rowOf(page, 'Fictional Vihaan').getByTestId('fee-chip')).toHaveText('Disputed');
  await openInvoice(page, 'Fictional Vihaan');
  await page.getByRole('textbox', { name: 'Reason (required)', exact: true }).fill('Fictional settled');
  await page.getByRole('button', { name: 'Resolve dispute', exact: true }).click();
  await expect(page.getByText('Dispute Open', { exact: true })).toHaveCount(0);
});

test('FV3-10v void with a reason; dispute shows an honest "not available yet" when the database update is missing', async ({ page }) => {
  await openFees(page);
  await page.evaluate(() => { window.__feeFixture.disputeMissing = true; });
  await page.getByRole('button', { name: 'Refresh fees', exact: true }).click();
  await openInvoice(page, 'Fictional Aarav');
  await expect(page.getByTestId('fee-dispute-unavailable')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open dispute', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Void invoice', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('A reason is required');
  await page.getByRole('textbox', { name: 'Reason (required)', exact: true }).fill('Fictional duplicate');
  await page.getByRole('button', { name: 'Void invoice', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByText('Voided invoice', { exact: true })).toBeVisible();
});

test('FV3-10r a failed dispute read is NOT "not available yet": it says it could not load, offers Retry, keeps dispute buttons hidden, and Retry recovers', async ({ page }) => {
  await openFees(page);
  await page.evaluate(() => { window.__feeFixture.disputeFail = true; });
  await page.getByRole('button', { name: 'Refresh fees', exact: true }).click();
  await openInvoice(page, 'Fictional Aarav');
  await expect(page.getByText('Disputes could not be loaded. Retry.', { exact: true })).toBeVisible();
  await expect(page.getByText(/not available yet/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open dispute', exact: true })).toHaveCount(0);
  await page.evaluate(() => { window.__feeFixture.disputeFail = false; });
  await page.getByRole('button', { name: 'Retry loading disputes', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open dispute', exact: true })).toBeVisible();
});
