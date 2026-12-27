// Fees while the list on the screen is from before a payment (review of #827, second round): a fee that was confirmed cannot be confirmed again, nothing untrue is said, and the coach is told that the list is old. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { KIDS, SUBJECTS, button, calls, openMenu, openToday } from './w6-support';

const kids = KIDS.drawing.slice(0, 3).sort(), ID = '00000000-0000-4000-8000-000000000009', sure = (name: string) => button(page_, `Confirm paid, ${name}, ₹2,000`); let page_: Page;
const pay = async (name: string) => { await sure(name).click(); await page_.getByTestId('v6-sheet').getByRole('button', { name: 'UPI', exact: true }).click(); };
const students = (names = kids) => names.map((name, i) => ({ id: `k${i}`, name, archived_at: null })), enrolments = (batches = kids.map(() => 'b1')) => batches.map((batch_id, i) => ({ id: `e${i}`, batch_id, student_id: `k${i}`, starts_on: '2026-01-01', ends_on: null }));
async function open(page: Page, tables: Record<string, unknown[]> = {}, answer: unknown = ID) {
  page_ = page; await openToday(page, SUBJECTS[0], { rpcs: { collect_student_fee: answer }, tables: { students: students(), enrolments: enrolments(), fee_invoice_balances: [], enrolment_pauses: [], ...tables } });
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = async (i: any, n: any) => { if (w.__lost && /fee_invoice_balances/.test(String(i?.url ?? i))) throw new TypeError('Failed to fetch'); return inner(i, n); }; });
  await openMenu(page); await button(page, /Fees/).click(); await expect(page.getByTestId('v6-fees')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
}
/** From now on the list cannot be read: the server refuses, or no answer comes. */
const breaks = (page: Page, how: string) => page.evaluate(h => { const w = window as any; if (h === 'lost') w.__lost = true; else w.__data.tables.fee_invoice_balances = { fail: 500 }; }, how);
const heals = (page: Page, paid: string[]) => page.evaluate(([ids, names]) => { const w = window as any; w.__lost = false; w.__data.tables.fee_invoice_balances = ids.map((e: string, i: number) => ({ id: `00000000-0000-4000-8000-00000000001${i}`, academy_id: 'academy-test', enrolment_id: e, billing_month: '2026-12-01', due_on: '2026-12-31', amount_paise: 200000, paid_paise: 200000, balance_paise: 0, excess_paise: 0, test_paise: 0, student_name: names[Number(e.slice(1))], batch_name: 'Beginners', created_at: '2026-12-01T00:00:00Z', created_by: null, voided_at: null, voided_by: null, void_reason: null })); }, [paid, kids] as const);
const sent = async (page: Page) => (await calls(page)).filter(c => c[0] === 'collect_student_fee').map(c => c[1].target_enrolment), OLD = '📡 No answer right now. This is what was there before.', LONG = { timeout: 20_000 };

for (const how of ['refused', 'lost']) test(`two fees confirmed while the list is ${how}: neither can be confirmed again, the list is said to be old, and Try again reads it`, async ({ page }) => {
  test.setTimeout(90_000); await open(page); await breaks(page, how);
  await pay(kids[0]); await expect(sure(kids[1])).toBeEnabled(LONG); await expect(sure(kids[0])).toBeDisabled(); await expect(page.getByTestId('v6-offline')).toHaveText(OLD);
  await pay(kids[1]); await expect.poll(() => sent(page)).toEqual(['e0', 'e1']); await expect(sure(kids[2])).toBeEnabled(LONG); await expect(sure(kids[0])).toBeDisabled(); await expect(sure(kids[1])).toBeDisabled();
  await expect(page.getByText(/up to date now/)).toHaveCount(0); await expect(page.getByTestId('v6-offline')).toHaveCount(1);
  await heals(page, ['e0', 'e1']); await button(page, 'Try again').click(); for (const k of [0, 1]) await expect(button(page, new RegExp(`Open ${kids[k]}’s fee record$`))).toBeVisible(LONG); await expect(page.getByTestId('v6-offline')).toHaveCount(0); await expect(sure(kids[2])).toBeEnabled(); expect(await sent(page)).toEqual(['e0', 'e1']);
});
test('a payment without an answer, saved by Try again while the list cannot be read: it is not asked about again and that child stays off', async ({ page }) => {
  test.setTimeout(90_000); await open(page, {}, { fail: 500 }); await pay(kids[0]); await expect(page.getByText(/could not check that the last payment was saved/)).toBeVisible(LONG);
  await breaks(page, 'refused'); await page.evaluate(id => { (window as any).__data.rpcs.collect_student_fee = id; }, ID); await button(page, 'Try again').click(); await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible(LONG);
  await expect(page.getByText(/could not check that the last payment was saved/)).toHaveCount(0); await expect(sure(kids[1])).toBeEnabled(LONG); await expect(sure(kids[0])).toBeDisabled(); await expect(page.getByTestId('v6-offline')).toHaveText(OLD);
});
test('a refused payment does not call an old list up to date', async ({ page }) => {
  test.setTimeout(60_000); await open(page, {}, { fail: 409, code: 'P0409', message: 'This fee changed' }); await breaks(page, 'refused'); await pay(kids[0]); await expect(page.getByText('This fee changed. Nothing was marked.', { exact: true })).toBeVisible(LONG); await expect(page.getByText(/up to date now/)).toHaveCount(0); await expect(page.getByTestId('v6-offline')).toHaveText(OLD);
  await heals(page, []); await button(page, 'Try again').click(); await expect(page.getByTestId('v6-offline')).toHaveCount(0, LONG); await expect(sure(kids[0])).toBeEnabled();
});
test('two children of one name: a screen reader hears the class in each button', async ({ page }) => {
  const batches = ['Beginners', 'Intermediate'].map((name, i) => ({ id: `b${i + 1}`, name, archived_at: null, monthly_fee_paise: 200000 }));
  await open(page, { batches, students: students(['Aarav', 'Aarav', 'Mira S']), enrolments: enrolments(['b1', 'b2', 'b1']) });
  for (const name of ['Confirm paid, Aarav, ₹2,000, Beginners', 'Confirm paid, Aarav, ₹2,000, Intermediate', 'Confirm paid, Mira S, ₹2,000']) await expect(button(page, name)).toHaveCount(1);
});
