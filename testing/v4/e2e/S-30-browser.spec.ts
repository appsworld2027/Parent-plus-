// S-30 browser journey: part payment and receipt reversal screens. Reason required, balances shown.
// Oracle: 05-scenarios.md S-30; prototype v4 views `inv` and `reverse` (exact copy). Fictional data; fixture backend (no real service).
// Invoice Rs 1,200 with a Rs 500 receipt (balance Rs 700). The Fees screen shows the v4 copy (P99, 6 Dec 2026).
import { expect, test, type Page } from '@playwright/test';
import { openFees, rowOf } from '../../../e2e/support/feesV3';
import { TODAY, MONTH, addDays } from '../../../e2e/support/feesV3';

const NAME = 'Fictional Ria';
const rows = [{ name: NAME, amount: 120000, paid: 50000, due: addDays(TODAY, 5), month: MONTH }];
const feedback = (page: Page) => page.getByTestId('action-feedback');
const receipts = (page: Page) => page.getByTestId('fee-receipt');
const fixturePayments = (page: Page) => page.evaluate(() => window.__feeFixture.payments.map((p: { amount_paise: number; reversal: unknown }) => ({ amount: p.amount_paise, reversed: !!p.reversal })));

async function openInvoice(page: Page) {
  // The app's "today" must be the fixtures' TODAY (computed when this file loads). Near IST midnight the two differed and
  // B6's "tomorrow" became the browser's today (CI #491, 00:03 IST). Pin the browser clock to 12:00 IST on TODAY.
  await page.clock.install({ time: new Date(`${TODAY}T12:00:00+05:30`) });
  await openFees(page, rows);
  await rowOf(page, NAME).click();
  await expect(page.getByRole('heading', { name: `${NAME} · ${MONTH}`, exact: true })).toBeVisible();
}
async function confirm(page: Page) {
  const c = page.getByRole('button', { name: 'Confirm fee save', exact: true }).last();
  await expect(c).toBeVisible(); await c.click();
}
async function enter(page: Page, amount: string, date?: string) {
  await page.getByRole('button', { name: 'Record manual payment', exact: true }).click();
  await page.getByRole('textbox', { name: 'Amount received (₹)', exact: true }).fill(amount);
  if (date) await page.getByRole('textbox', { name: 'Received date (YYYY-MM-DD)', exact: true }).fill(date);
  await page.getByRole('button', { name: 'Review manual payment', exact: true }).click();
}
async function record(page: Page, amount: string) { await enter(page, amount); await confirm(page); await expect(feedback(page)).toContainText('Manual payment recorded.'); }
async function openReverse(page: Page, receipt = receipts(page).first()) { await receipt.getByRole('button', { name: 'Reverse', exact: true }).click(); await expect(page.getByText('Reverse receipt', { exact: true })).toBeVisible(); }
async function reverseWith(page: Page, reason: string) {
  await page.getByRole('textbox', { name: 'Reason (required)', exact: true }).fill(reason);
  await page.getByRole('button', { name: 'Review correction', exact: true }).click(); await confirm(page);
}

// ---- What the product does today: regression guards ----
test('S-30 B1 invoice of Rs 1,200 with a Rs 500 receipt shows "Balance ₹700", one receipt of ₹500 by UPI (outside app), no reversal yet', async ({ page }) => {
  await openInvoice(page);
  await expect(page.getByText('Balance ₹700', { exact: true })).toBeVisible();
  await expect(page.getByText(/amount fixed at ₹1,200/)).toBeVisible();
  await expect(receipts(page)).toHaveCount(1);
  await expect(receipts(page).first()).toContainText('₹500');
  await expect(receipts(page).first()).toContainText('2026-11-03 · UPI (outside app)');
  await expect(receipts(page).first().getByRole('button', { name: 'Reverse', exact: true })).toBeVisible();
  await expect(page.getByText('Reversed', { exact: true })).toHaveCount(0);
});
test('S-30 B2 a second part payment of Rs 300 leaves "Balance ₹400" with two receipts; a third above the balance (₹400.01) is refused and changes nothing', async ({ page }) => {
  await openInvoice(page);
  await record(page, '300');
  await expect(page.getByText('Balance ₹400', { exact: true })).toBeVisible();
  await expect(receipts(page)).toHaveCount(2);
  await enter(page, '400.01');
  await expect(feedback(page)).toContainText('That is more than the balance.');
  await expect(page.getByRole('button', { name: 'Confirm fee save', exact: true })).toHaveCount(0);
  expect(await fixturePayments(page)).toEqual([{ amount: 50000, reversed: false }, { amount: 30000, reversed: false }]);
  // Boundary: exactly the balance (₹400) is accepted and clears the balance.
  await page.getByRole('textbox', { name: 'Amount received (₹)', exact: true }).fill('400');
  await page.getByRole('button', { name: 'Review manual payment', exact: true }).click(); await confirm(page);
  await expect(feedback(page)).toContainText('Manual payment recorded.');
  await expect(page.getByText('Balance ₹0', { exact: true })).toBeVisible();
  expect(await fixturePayments(page)).toEqual([{ amount: 50000, reversed: false }, { amount: 30000, reversed: false }, { amount: 40000, reversed: false }]);
});
test('S-30 B3 reversing the Rs 500 receipt with "Cheque bounced" keeps the original receipt, marks it Reversed with the reason and restores "Balance ₹1,200"', async ({ page }) => {
  await openInvoice(page);
  await openReverse(page);
  await reverseWith(page, 'Cheque bounced');
  await expect(feedback(page)).toContainText('Manual record reversed.');
  await expect(feedback(page)).toContainText('No refund was made.');
  await expect(receipts(page)).toHaveCount(1);
  await expect(receipts(page).first()).toContainText('₹500');
  await expect(receipts(page).first()).toContainText('Reversed');
  await expect(receipts(page).first()).toContainText('Reason: Cheque bounced');
  await expect(page.getByText('Balance ₹1,200', { exact: true })).toBeVisible();
  await expect(receipts(page).first().getByRole('button', { name: 'Reverse', exact: true })).toHaveCount(0);
  expect(await fixturePayments(page)).toEqual([{ amount: 50000, reversed: true }]);
});
test('S-30 B4 an empty reason and a reason of only spaces are refused: nothing to confirm, receipt stays live, balance stays ₹700', async ({ page }) => {
  await openInvoice(page);
  await openReverse(page);
  const review = page.getByRole('button', { name: 'Review correction', exact: true });
  await review.click();
  await expect(feedback(page)).toContainText('A reason is required.');
  await expect(page.getByRole('button', { name: 'Confirm fee save', exact: true })).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Reason (required)', exact: true }).fill('   ');
  await review.click();
  await expect(page.getByRole('button', { name: 'Confirm fee save', exact: true })).toHaveCount(0);
  expect(await fixturePayments(page)).toEqual([{ amount: 50000, reversed: false }]);
  await page.getByRole('button', { name: 'Cancel fee entry', exact: true }).click();
  await page.getByRole('button', { name: 'Discard fee entries', exact: true }).click();
  await expect(page.getByText('Balance ₹700', { exact: true })).toBeVisible();
});
test('S-30 B5 two receipts (500 and 300): reversing only the ₹300 one gives "Balance ₹700" and leaves the ₹500 receipt live', async ({ page }) => {
  await openInvoice(page);
  await record(page, '300');
  await openReverse(page, receipts(page).filter({ hasText: '₹300' }));
  await reverseWith(page, 'Wrong child');
  await expect(page.getByText('Balance ₹700', { exact: true })).toBeVisible();
  await expect(receipts(page).filter({ hasText: '₹300' })).toContainText('Reason: Wrong child');
  await expect(receipts(page).filter({ hasText: '₹500' }).getByRole('button', { name: 'Reverse', exact: true })).toBeVisible();
  expect(await fixturePayments(page)).toEqual([{ amount: 50000, reversed: false }, { amount: 30000, reversed: true }]);
});
test('S-30 B6 a receipt of zero, a negative amount and a future date are refused and nothing is saved', async ({ page }) => {
  await openInvoice(page);
  await enter(page, '0'); await expect(feedback(page)).toContainText('Enter an amount above zero');
  await page.getByRole('textbox', { name: 'Amount received (₹)', exact: true }).fill('-5');
  await page.getByRole('button', { name: 'Review manual payment', exact: true }).click();
  await expect(feedback(page)).toContainText('Enter an amount above zero');
  await page.getByRole('textbox', { name: 'Amount received (₹)', exact: true }).fill('100');
  await page.getByRole('textbox', { name: 'Received date (YYYY-MM-DD)', exact: true }).fill(addDays(TODAY, 1));
  await page.getByRole('button', { name: 'Review manual payment', exact: true }).click();
  await expect(feedback(page)).toContainText('The date cannot be empty or in the future.');
  await expect(page.getByRole('button', { name: 'Confirm fee save', exact: true })).toHaveCount(0);
  expect(await fixturePayments(page)).toEqual([{ amount: 50000, reversed: false }]);
});
test('S-30 B7 reversing the only receipt twice is impossible: after the reversal the receipt has no Reverse button, so the first reason cannot be replaced', async ({ page }) => {
  await openInvoice(page);
  await openReverse(page); await reverseWith(page, 'Entered twice');
  await expect(receipts(page).first()).toContainText('Reason: Entered twice');
  await expect(page.getByRole('button', { name: 'Reverse', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Refresh invoice', exact: true }).click();
  await expect(receipts(page).first()).toContainText('Reason: Entered twice');
  expect((await fixturePayments(page)).length).toBe(1);
});

// ---- Prototype v4 copy (exact strings from views inv / reverse and actions receipt / doreverse) ----
test('S-30 B8 the reverse screen says "₹500. A reversal is not a refund. The original is kept." as one line', async ({ page }) => {
  await openInvoice(page); await openReverse(page);
  await expect(page.getByText('₹500. A reversal is not a refund. The original is kept.', { exact: true })).toBeVisible({ timeout: 3000 });
});
test('S-30 B9 a blank reason on Reverse says exactly "A reason is required."', async ({ page }) => {
  await openInvoice(page); await openReverse(page);
  await page.getByRole('button', { name: 'Review correction', exact: true }).click();
  await expect(feedback(page)).toHaveText('A reason is required.', { timeout: 3000 });
});
test('S-30 B10 a reversed receipt line reads "reversed: Cheque bounced" with a "Reversed" pill', async ({ page }) => {
  await openInvoice(page); await openReverse(page); await reverseWith(page, 'Cheque bounced');
  await expect(receipts(page).first().getByText('2026-11-03 · UPI (outside app) · reversed: Cheque bounced', { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(receipts(page).first().getByText('Reversed', { exact: true })).toBeVisible({ timeout: 3000 });
});
test('S-30 B11 the receipt form has a "Save receipt" button that saves once and says "Receipt saved."', async ({ page }) => {
  await openInvoice(page);
  await page.getByRole('button', { name: 'Record manual payment', exact: true }).click();
  await page.getByRole('textbox', { name: 'Amount received (₹)', exact: true }).fill('300');
  await expect(page.getByRole('button', { name: 'Save receipt', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Save receipt', exact: true }).click();
  await expect(page.getByText('Receipt saved.', { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(receipts(page)).toHaveCount(2, { timeout: 3000 });
  await expect(page.getByText('Balance ₹400', { exact: true })).toBeVisible({ timeout: 3000 });
  expect(await fixturePayments(page)).toEqual([{ amount: 50000, reversed: false }, { amount: 30000, reversed: false }]);
});
test('S-30 B12 a receipt above the balance says "That is more than the balance. Overpayment rules are not decided (D-23)."', async ({ page }) => {
  await openInvoice(page); await enter(page, '700.01');
  await expect(feedback(page)).toHaveText('That is more than the balance. Overpayment rules are not decided (D-23).', { timeout: 3000 });
});
test('S-30 B13 a zero amount says "Enter an amount above zero with up to 2 decimals." and a future date says "The date cannot be empty or in the future."', async ({ page }) => {
  await openInvoice(page); await enter(page, '0');
  await expect(feedback(page)).toHaveText('Enter an amount above zero with up to 2 decimals.', { timeout: 3000 });
  await page.getByRole('textbox', { name: 'Amount received (₹)', exact: true }).fill('100');
  await page.getByRole('textbox', { name: 'Received date (YYYY-MM-DD)', exact: true }).fill(addDays(TODAY, 1));
  await page.getByRole('button', { name: 'Review manual payment', exact: true }).click();
  await expect(feedback(page)).toHaveText('The date cannot be empty or in the future.', { timeout: 3000 });
});
