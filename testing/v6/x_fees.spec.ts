// V6-XSC-32 to 37: fee records, opened from Fees. V6 draws none of it, so the look rules are measured (extra-rules.ts) on every page at three text sizes and three widths.
// What the pages do is tested in tests/component/v6extra-fees*.test.tsx, with the earlier screens' own tests; here is one walk per row.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, broken, rules } from './extra-rules';
import { KIDS, SUBJECTS, button, calls, openMenu, openToday, type Data } from './w6-support';

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`, COACH = '00000000-0000-0000-0000-000000000001', KID = KIDS.drawing;
const invoice = (n: number, over = {}) => ({ id: id(n), academy_id: 'academy-test', enrolment_id: `e${n}`, billing_month: '2026-12-01', due_on: '2026-12-31', amount_paise: 200000, paid_paise: 0, balance_paise: 200000, excess_paise: 0, test_paise: 0, student_name: KID[n], batch_name: 'Beginners', created_at: '2026-12-01T00:00:00Z', created_by: COACH, voided_at: null, voided_by: null, void_reason: null, ...over });
const PAID = invoice(0, { paid_paise: 200000, balance_paise: 0 }), PART = invoice(1, { paid_paise: 50000, balance_paise: 120000, credit_paise: 30000, due_on: '2026-12-10', excess_paise: 100, test_paise: 100 }), DUE = invoice(2), VOID = invoice(3, { voided_at: '2026-12-05T03:00:00Z', voided_by: COACH, void_reason: 'Fictional double entry' });
const payment = (n: number, over = {}) => ({ id: `p${n}`, amount_paise: 50000, source: 'manual', mode: 'live', paid_on: '2026-12-09', method: 'upi', reference: 'Fictional 42', recorded_at: '2026-12-09T05:00:00Z', recorded_by: COACH, reversal: null, ...over });
const PAYMENTS = [payment(1), payment(2, { reversal: { reason: 'Fictional wrong child', reversed_at: '2026-12-10T05:00:00Z', reversed_by: COACH } })];
const RECON = { month: '2026-12', expected_paise: 800000, credit_paise: 30000, received_paise: 250000, outstanding_paise: 520000, excess_paise: 100, awaiting_confirmation: [{ claim_id: 'k1', invoice_id: id(1), claimed_at: '2026-12-20T05:00:00Z' }], reversed: [{ payment_id: 'p2', invoice_id: id(1), amount_paise: 50000, reason: 'Fictional wrong child' }], open_disputes: [id(2)] };
const target = (over = {}) => ({ invoice_id: id(1), amount_paise: 120000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Beginners 2026-12', open_claim: true, ...over });
const ROOT = '[data-testid=v6-more-fees]', sheet = '[data-testid=v6-sheet]';
async function open(page: Page, data: Data = {}, who: (typeof SUBJECTS)[number] = SUBJECTS[0]) {
  await openToday(page, who, { ...data, tables: { fee_invoice_balances: [PAID, PART, DUE, VOID], enrolment_pauses: [], fee_invoice_disputes: [{ invoice_id: id(2) }], fee_payment_claims: [{ id: 'k1' }], academy_payment_settings: [{ upi_vpa: 'coach@examplebank', payee_name: 'Fictional Studio' }], student_contacts: [], ...data.tables },
    rpcs: { get_fee_invoice: { invoice: PART, payments: PAYMENTS }, get_fee_payment_target: target(), fee_reconciliation: RECON, ...data.rpcs } });
  await openMenu(page); await button(page, /₹ Fees/).click(); await button(page, /Open fee records and payment details$/).click(); await expect(page.locator(ROOT)).toBeVisible(); await expect(page.getByTestId('fee-collected')).toBeVisible();
}
const heading = (page: Page, name: string) => page.locator(ROOT).getByRole('heading', { name, exact: true });
const sent = async (page: Page, name: string) => (await calls(page)).filter(c => c[0] === name);
const part = async (page: Page) => { await button(page, `Open invoice for ${KID[1]}`).click(); await expect(heading(page, `${KID[1]} · 2026-12`)).toBeVisible(); await expect(button(page, 'Confirm receipt')).toBeVisible(); };
const VIEWS: Record<string, (page: Page) => Promise<unknown>> = {
  list: async page => expect(page.getByTestId('fee-unbilled-row').first()).toBeVisible(),
  monthly: async page => { await button(page, 'Create monthly invoices').click(); await button(page, 'Dec').click(); await expect(button(page, 'Create these invoices')).toBeVisible(); },
  invoice: async page => { await part(page); await button(page, 'View receipt').first().click(); await expect(button(page, /^Share receipt/)).toBeVisible(); },
  receipt: async page => { await part(page); await button(page, 'Record manual payment').click(); },
  reverse: async page => { await part(page); await button(page, 'Reverse').click(); },
  collect: async page => { await button(page, `Record fee for ${KID[4]}`).click(); },
  plan: async page => { await button(page, 'Fee plan').click(); await button(page, 'Term').click(); await page.getByLabel('Rupees for the whole term', { exact: true }).fill('6000'); await page.getByLabel(/^Sibling discount/).fill('10'); await button(page, 'Save new fee').click(); await expect(page.getByTestId('fee-plan-result')).toBeVisible(); },
  recon: async page => { await button(page, 'Reconciliation').click(); await expect(button(page, 'Open paid claim 1 of 1')).toBeVisible(); },
};
for (const [name, go] of Object.entries(VIEWS)) for (const size of SIZES) test(`${name}: look rules, ${size} text`, async ({ page }, info) => {
  await open(page, { size }); await go(page);
  if (size === 'M') { await page.setViewportSize({ width: 390, height: 2300 }); await page.screenshot({ path: info.outputPath(`${name}.png`) }); }
  await rules(page, ROOT, { shot: w => info.outputPath(`${name}-${w}.png`) });
});
for (const who of SUBJECTS.slice(1)) test(`the colours follow the subject, ${who.id}`, async ({ page }) => { await open(page, {}, who); expect(await broken(page, ROOT, who.id)).toEqual([]); });

test('a paid child on Fees opens that child’s own record, and Back returns to Fees (QA-DEF-13336)', async ({ page }) => {
  await open(page, { rpcs: { get_fee_invoice: { invoice: PAID, payments: [] } } }); await button(page, 'Back').click(); await expect(page.getByTestId('v6-fees')).toBeVisible(); const row = page.getByRole('button', { name: /Open .+’s fee record$/ }).first(), name = (await row.getAttribute('aria-label'))!.replace(/^.*Open (.+)’s fee record$/, '$1');
  await row.click(); await expect(page.locator(ROOT).getByRole('heading', { name: `${name} · 2026-12`, exact: true })).toBeVisible();
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-fees')).toBeVisible(); await button(page, /Open fee records and payment details$/).click(); await expect(page.getByTestId('fee-collected')).toBeVisible();
});
const FOCUS = { 'a fee without an invoice': 'collect', 'a reversal': 'reverse' } as const;
for (const [what, view] of Object.entries(FOCUS)) for (const how of ['keyboard', 'pointer'] as const) test(`after ${what} is confirmed by ${how}, the focus is on the page's heading, not back in the closing question (QA-DEF-2210)`, async ({ page }) => {
  const press = (name: string) => how === 'keyboard' ? button(page, name).press('Enter') : button(page, name).click();
  await open(page, { rpcs: { collect_student_fee: id(1), reverse_manual_fee_payment: 'r1' } }); await VIEWS[view as 'collect'](page);
  if (view === 'collect') await page.getByLabel('Amount received (₹)', { exact: true }).fill('2000'); else await page.getByLabel('Reason (required)', { exact: true }).fill('Fictional wrong child');
  await press(view === 'collect' ? 'Review fee received' : 'Review correction'); await press('Confirm fee save'); await expect(page.getByTestId('v6-toast')).toContainText('anual'); await page.waitForTimeout(800); // longer than the sheet takes to fade
  expect(await page.evaluate(() => { const e = document.activeElement; return `${e?.getAttribute('role')} ${e?.closest('[data-testid=v6-sheet]') ? 'in the question' : 'on the page'}`; })).toBe('heading on the page');
});
test('32: the due date on the screen is the one the invoices get, not always the 10th (QA-DEF-14607)', async ({ page }) => {
  await open(page, { rpcs: { create_fee_invoice: id(4) } }); await VIEWS.monthly(page); const note = page.getByText(/^Due on .* The full monthly batch fee is used;/); await expect(note).toBeVisible(); const said = (await note.innerText()).split('. ')[0];
  await button(page, 'Create these invoices').click(); await button(page, 'Confirm fee save').click(); await expect(page.getByTestId('v6-toast')).toContainText('invoices created.'); const due: string = (await calls(page)).find(c => c[0] === 'create_fee_invoice')![1].due_date;
  expect(due).not.toMatch(/-10$/); expect(said).toBe(`Due on ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(due))}`);
});
test('32: monthly invoices are created only after the question, one request each', async ({ page }) => {
  await open(page, { rpcs: { create_fee_invoice: id(4) } }); await VIEWS.monthly(page);
  await expect(page.getByTestId('monthly-summary')).toHaveText(/^\d invoices · ₹/); await button(page, 'Create these invoices').click();
  await expect(page.locator(sheet)).toContainText('Amounts are fixed once created. No payment request is sent.'); expect(await broken(page, sheet)).toEqual([]); expect(await sent(page, 'create_fee_invoice')).toEqual([]);
  await button(page, 'Confirm fee save').click(); await expect(page.getByTestId('v6-toast')).toContainText('invoices created.');
  const made = await sent(page, 'create_fee_invoice'); expect(made.length).toBeGreaterThan(0); expect(new Set(made.map(c => c[1].target_enrolment)).size).toBe(made.length);
});
test('33: a mistaken receipt is reversed with a reason, and Back leads to Fees', async ({ page }) => {
  await open(page, { rpcs: { reverse_manual_fee_payment: 'r1' } }); await VIEWS.reverse(page);
  await button(page, 'Review correction').click(); const why = page.getByLabel('Reason (required)', { exact: true });
  await expect(why).toHaveAttribute('aria-invalid', 'true'); await expect(page.getByRole('alert').filter({ hasText: 'A reason is required.' })).toBeVisible(); await expect(page.getByTestId('v6-toast')).toHaveCount(0); // under its field, over nothing (review of #770)
  await why.pressSequentially('F'); await expect(page.getByText('A reason is required.')).toHaveCount(0);
  await page.getByLabel('Reason (required)', { exact: true }).fill('Fictional wrong child'); await button(page, 'Review correction').click(); await button(page, 'Confirm fee save').click();
  await expect(page.getByText('Manual record reversed.', { exact: false })).toBeVisible(); expect((await sent(page, 'reverse_manual_fee_payment')).map(c => c[1])).toMatchObject([{ target_payment: 'p1', correction_reason: 'Fictional wrong child' }]);
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-fees')).toBeVisible();
});
test('34: a fee without an invoice is recorded once; leaving with it typed asks first', async ({ page }) => {
  await open(page, { rpcs: { collect_student_fee: id(1) } }); await VIEWS.collect(page);
  await page.getByLabel('Amount received (₹)', { exact: true }).fill('2000'); await page.getByRole('radio', { name: 'UPI', exact: true }).click();
  await button(page, 'Back').click(); await expect(page.locator(sheet)).toContainText('Leave without saving?'); await button(page, 'Keep editing').click(); await expect(page.getByLabel('Amount received (₹)', { exact: true })).toHaveValue('2000');
  await button(page, 'Review fee received').click(); await button(page, 'Confirm fee save').dblclick(); await expect(page.getByTestId('v6-toast')).toContainText('Manual payment recorded.');
  expect((await sent(page, 'collect_student_fee')).map(c => c[1])).toMatchObject([{ target_enrolment: 'e4', payment_amount: 200000, payment_method: 'upi' }]);
});
test('35: a new fee starts today or later and is saved once', async ({ page }) => {
  await open(page, { rpcs: { set_fee_plan: 'x1' } }); await button(page, 'Fee plan').click(); await button(page, 'Intermediate').click();
  await page.getByLabel('New monthly fee in rupees', { exact: true }).fill('2500'); await page.getByLabel('Starts on (YYYY-MM-DD)', { exact: true }).fill('2026-12-01'); await button(page, 'Save new fee').click(); expect(await sent(page, 'set_fee_plan')).toEqual([]);
  await page.getByLabel('Starts on (YYYY-MM-DD)', { exact: true }).fill('2027-01-01'); await button(page, 'Save new fee').click(); await expect(page.getByText('Saved from 2027-01-01. Past invoices are not changed.')).toBeVisible();
  expect((await sent(page, 'set_fee_plan')).map(c => c[1])).toMatchObject([{ target_batch: 'b2', new_fee_paise: 250000, from_day: '2027-01-01' }]);
});
test('36: a paid claim opens its invoice, where the coach confirms it once', async ({ page }) => {
  await open(page, { rpcs: { confirm_upi_claim: 'p9' } }); await VIEWS.recon(page); await button(page, 'Open paid claim 1 of 1').click();
  await expect(page.getByText('Confirm only when the money arrived. Tapping twice records one receipt.')).toBeVisible(); await button(page, 'Confirm receipt').dblclick();
  await expect.poll(async () => (await sent(page, 'confirm_upi_claim')).length).toBe(1);
});
test('37: UPI details are checked, then saved', async ({ page }) => {
  await open(page, { rpcs: { set_academy_payment_settings: null } }); await button(page, 'Fee plan').click(); const upi = page.getByLabel('UPI id', { exact: true }); await expect(upi).toHaveValue('coach@examplebank');
  await upi.fill('not a upi id'); await button(page, 'Save payment details').click(); await expect(page.getByText('Enter a valid UPI id such as name@bank.')).toBeVisible(); expect(await sent(page, 'set_academy_payment_settings')).toEqual([]);
  await upi.fill('new@examplebank'); await button(page, 'Save payment details').click(); await expect(page.getByText('Saved. Families see this name and UPI id when they pay.')).toBeVisible(); expect(await broken(page, ROOT)).toEqual([]);
});
test('a voided invoice shows why, and a failed read shows no numbers', async ({ page }) => {
  await open(page, { rpcs: { get_fee_invoice: { invoice: VOID, payments: [] } } }); await button(page, `Open invoice for ${KID[3]}`).click(); await expect(page.getByText(/Reason: Fictional double entry/)).toBeVisible(); await expect(button(page, 'Void invoice')).toHaveCount(0); expect(await broken(page, ROOT)).toEqual([]);
  await page.evaluate(() => { (window as any).__data.tables.fee_invoice_balances = { fail: 500 }; }); await button(page, 'Back to fees').click(); await expect(page.locator(ROOT).getByTestId('v6-error')).toBeVisible(); /* where the list would stand, not in a box (QA-DEF-13850) */ await expect(page.getByTestId('fee-collected')).toHaveCount(0); expect(await broken(page, ROOT)).toEqual([]);
});

// QA-DEF-13850, V6-R-33: what could not be read is said where it would stand, with Try again; never only in the box of the earlier look, and never as "Loading" without end.
const failing = (page: Page, name: string | null) => page.evaluate(n => { const w = window as any; w.__noFees = n; if (w.__feesCut) return; w.__feesCut = true; const inner = w.fetch.bind(w); w.fetch = async (i: any, o?: any) => (w.__noFees && String(i?.url ?? i).includes(w.__noFees) ? new Response(JSON.stringify({ message: 'private schema failure' }), { status: 500, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); }, name);
const error = (page: Page) => page.locator(ROOT).getByTestId('v6-error'), noBox = async (page: Page) => { await expect(page.getByRole('button', { name: /^Dismiss/ })).toHaveCount(0); await expect(page.getByTestId('v6-toast')).toHaveCount(0); await expect(page.getByText('private schema failure')).toHaveCount(0); };
test('the records cannot be read: the page says so in place of the list, and Try again brings it', async ({ page }, info) => {
  await open(page); await failing(page, '/fee_invoice_balances'); await button(page, 'Refresh fees').click(); await expect(error(page)).toBeVisible(); await noBox(page); await expect(page.getByTestId('fee-collected')).toHaveCount(0); await expect(page.locator(ROOT).getByText('No invoices', { exact: false })).toHaveCount(0); await expect(page.locator(ROOT).getByText(/what was there before/)).toHaveCount(0);
  await expect(button(page, 'Overdue')).toHaveCount(0); await rules(page, ROOT, { shot: w => info.outputPath(`fees-failed-${w}.png`) });
  await failing(page, null); await button(page, 'Try again').click(); await expect(page.getByTestId('fee-collected')).toBeVisible(); await expect(error(page)).toHaveCount(0);
});
test('Fee plan, when the records were never read: says so there, not "Loading" for ever; Try again brings the classes', async ({ page }) => {
  const rows = [PAID, PART, DUE, VOID]; await openToday(page, SUBJECTS[0], { tables: { fee_invoice_balances: rows, enrolment_pauses: [], fee_invoice_disputes: [], fee_payment_claims: [], academy_payment_settings: [], student_contacts: [] } }); await openMenu(page); await button(page, /₹ Fees/).click(); await expect(button(page, /Open fee records and payment details$/)).toBeVisible(); await failing(page, '/fee_invoice_balances'); await button(page, /Open fee records and payment details$/).click();
  await expect(error(page)).toBeVisible(); await noBox(page); await button(page, 'Fee plan').click(); await expect(error(page)).toBeVisible(); await expect(page.getByText(/^Loading your/)).toHaveCount(0); await expect(button(page, 'Save new fee')).toHaveCount(0);
  await failing(page, null); await button(page, 'Try again').click(); await expect(button(page, 'Save new fee')).toBeVisible(); await expect(error(page)).toHaveCount(0); await noBox(page);
});
test('monthly invoices, when the month could not be read: says so there; Try again and another month both read', async ({ page }) => {
  await open(page); await failing(page, '/fee_invoice_balances'); await button(page, 'Create monthly invoices').click(); await expect(error(page)).toBeVisible(); await noBox(page); await expect(button(page, 'Create these invoices')).toHaveCount(0);
  await failing(page, null); await button(page, 'Try again').click(); await expect(page.getByTestId('monthly-summary')).toBeVisible(); await expect(error(page)).toHaveCount(0);
  await button(page, 'Back to fees').click(); await failing(page, '/fee_invoice_balances'); await button(page, 'Create monthly invoices').click(); await expect(error(page)).toBeVisible(); await failing(page, null); await button(page, 'Dec').click(); await expect(page.getByTestId('monthly-summary')).toBeVisible(); await expect(error(page)).toHaveCount(0);
});
