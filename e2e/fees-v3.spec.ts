// Fees V3 parity (BUILD_LIST items 1-11). Pure rules: tests/fees-v3.test.ts. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { login } from './support/backend';
import { feesBackend } from './support/feesBackend';
import type { Invoice } from '../src/fees/model';

const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function monthsAround(today: string) {
  const [y, m] = today.slice(0, 7).split('-').map(Number);
  return [-1, 0, 1].map(by => { const i = y * 12 + (m - 1) + by; return { month: `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, label: SHORT[i % 12] }; });
}
const TODAY = todayIST(), MONTH = TODAY.slice(0, 7), [PREV, CUR, NEXT] = monthsAround(TODAY);
const RIA_ENROLMENT = '00000000-0000-0000-0000-000000000041';

type Seed = { name: string; amount?: number; paid?: number; due: string; month?: string; voided?: boolean; enrolment?: string };
async function seed(page: Page, rows: Seed[]) {
  await page.evaluate(({ rows }) => {
    const f = window.__feeFixture;
    rows.forEach((r, i) => {
      const id = `3000000${i}-0000-0000-0000-00000000000${i}`;
      f.invoices.push({ id, academy_id: 'academy-test', enrolment_id: r.enrolment ?? `00000000-0000-0000-0000-0000000009${i}0`, billing_month: `${r.month}-01`, due_on: r.due, amount_paise: r.amount ?? 250000,
        paid_paise: 0, balance_paise: 0, excess_paise: 0, test_paise: 0, student_name: r.name, batch_name: 'Clay Juniors', created_at: `2026-11-0${i + 1}T10:00:00.000Z`,
        created_by: null, voided_at: r.voided ? '2026-11-05T00:00:00.000Z' : null, voided_by: null, void_reason: r.voided ? 'Fictional duplicate' : null });
      if (r.paid) f.payments.push({ id: `4000000${i}-0000-0000-0000-00000000000${i}`, invoice_id: id, request_id: `5000000${i}-0000-0000-0000-00000000000${i}`, amount_paise: r.paid, source: 'manual', mode: 'live',
        paid_on: '2026-11-03', method: 'upi', reference: null, recorded_at: '2026-11-03T10:00:00.000Z', recorded_by: null, reversal: null });
    });
    sessionStorage.setItem('__fictional_fees', JSON.stringify({ invoices: f.invoices, payments: f.payments }));
  }, { rows: rows.map(r => ({ ...r, month: r.month ?? MONTH })) });
}
const SEED: Seed[] = [
  { name: 'Fictional Ria', paid: 250000, due: addDays(TODAY, -3) },
  { name: 'Fictional Aarav', due: addDays(TODAY, -2) },
  { name: 'Fictional Kiara', due: addDays(TODAY, 9) },
  { name: 'Fictional Vihaan', paid: 100000, due: addDays(TODAY, -1) },
  { name: 'Fictional Myra', due: addDays(TODAY, 5), voided: true },
  { name: 'Fictional Old Debt', due: `${PREV.month}-10`, month: PREV.month },
];
async function openFees(page: Page, rows: Seed[] = SEED) {
  await feesBackend(page); await login(page);
  await seed(page, rows);
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Refresh fees', exact: true })).toBeEnabled();
}
const rowOf = (page: Page, name: string) => page.getByRole('button', { name: `Open invoice for ${name}`, exact: true });

test('FV3-01 month chips replace the billing-month field; choosing one loads that month', async ({ page }) => {
  await openFees(page);
  await expect(page.getByRole('textbox', { name: 'Billing month (YYYY-MM)' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Show month', exact: true })).toHaveCount(0);
  for (const chip of [PREV, CUR, NEXT]) await expect(page.getByRole('button', { name: chip.label, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: CUR.label, exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(rowOf(page, 'Fictional Aarav')).toBeVisible();
  await page.getByRole('button', { name: NEXT.label, exact: true }).click();
  await expect(page.getByRole('button', { name: NEXT.label, exact: true })).toHaveAttribute('aria-selected', 'true');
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
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-selected', 'true');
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
  await expect(page.getByRole('button', { name: 'Overdue · all months', exact: true })).toHaveAttribute('aria-selected', 'true');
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
