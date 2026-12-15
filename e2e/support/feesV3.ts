// Shared fixtures for the Fees V3 specs. Fictional data only.
import { expect, type Page } from '@playwright/test';
import { login } from './backend';
import { feesBackend } from './feesBackend';
import { academyDay, addDaysTo } from './academyDay';

export const todayIST = () => academyDay();
export const addDays = addDaysTo;
export const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function monthsAround(today: string) {
  const [y, m] = today.slice(0, 7).split('-').map(Number);
  return [-1, 0, 1].map(by => { const i = y * 12 + (m - 1) + by; return { month: `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, label: SHORT[i % 12] }; });
}
export const TODAY = todayIST(), MONTH = TODAY.slice(0, 7), [PREV, CUR, NEXT] = monthsAround(TODAY);
export const RIA_ENROLMENT = '00000000-0000-0000-0000-000000000041';

export type Seed = { name: string; amount?: number; paid?: number; due: string; month?: string; voided?: boolean; enrolment?: string };
export async function seed(page: Page, rows: Seed[]) {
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
export const SEED: Seed[] = [
  { name: 'Fictional Ria', paid: 250000, due: addDays(TODAY, -3) },
  { name: 'Fictional Aarav', due: addDays(TODAY, -2) },
  { name: 'Fictional Kiara', due: addDays(TODAY, 9) },
  { name: 'Fictional Vihaan', paid: 100000, due: addDays(TODAY, -1) },
  { name: 'Fictional Myra', due: addDays(TODAY, 5), voided: true },
  { name: 'Fictional Old Debt', due: `${PREV.month}-10`, month: PREV.month },
];
export async function openFees(page: Page, rows: Seed[] = SEED) {
  // The app's "today" must be the fixtures' TODAY (computed when this file loads). Near IST midnight they differed and
  // "tomorrow" or "overdue" changed meaning mid-run (S-30 B6 on #491, 00:03 IST). Pin the browser clock to 12:00 IST on TODAY.
  await page.clock.install({ time: new Date(`${TODAY}T12:00:00+05:30`) });
  await feesBackend(page); await login(page);
  await seed(page, rows);
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Refresh fees', exact: true })).toBeEnabled();
}
export const rowOf = (page: Page, name: string) => page.getByRole('button', { name: `Open invoice for ${name}`, exact: true });


// The V3 way to issue Fictional Ria's invoice for this month, then open it.
export async function createViaMonthly(page: Page, open = true) {
  await page.getByRole('button', { name: 'Create monthly invoices', exact: true }).click();
  await page.getByRole('button', { name: CUR.label, exact: true }).click();
  await page.getByRole('button', { name: 'Create these invoices', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Invoice created.');
  await expect(page.getByRole('button', { name: 'Confirm fee save', exact: true })).toHaveCount(0);
  if (open) { await page.getByRole('button', { name: 'Open invoice for Fictional Ria', exact: true }).click(); await expect(page.getByRole('button', { name: 'Refresh invoice', exact: true })).toBeVisible(); }
}
