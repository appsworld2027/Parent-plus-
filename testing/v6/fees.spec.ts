// V6-SCR-47, route `fees`, beside the locked prototype, and its behaviour. Real records: the row order, names and amounts come from the data.
// V6 draws a paid row and the last line as plain words; in the app they also open the full records, so those are buttons.
import { expect, test, type Page } from '@playwright/test';
import { KIDS, SUBJECTS, button, calls, fits, openMenu, openToday, same, type Data, type Subject } from './w6-support';

const OPENS = /^(.+, ₹[\d,]+ · Paid, Open .+’s fee record|Parents pay you directly by UPI link\. You confirm\. Open fee records and payment details)$/;
const five = (who: Subject) => KIDS[who.id].slice(0, 5).sort((a, b) => a.localeCompare(b));
const invoice = (i: number, name: string, over = {}) => ({ id: `00000000-0000-4000-8000-00000000000${i}`, academy_id: 'academy-test', enrolment_id: `e${i}`, billing_month: '2026-12-01', due_on: '2026-12-31', amount_paise: 200000, paid_paise: 200000, balance_paise: 0, excess_paise: 0, test_paise: 0, student_name: name, batch_name: 'Beginners', created_at: '2026-12-01T00:00:00Z', created_by: null, voided_at: null, voided_by: null, void_reason: null, ...over });
const tables = (who: Subject, invoices: unknown[] = five(who).slice(0, 3).map((n, i) => invoice(i, n))): NonNullable<Data['tables']> => ({
  students: five(who).map((name, i) => ({ id: `k${i}`, name, archived_at: null })), enrolments: five(who).map((_, i) => ({ id: `e${i}`, batch_id: 'b1', student_id: `k${i}`, starts_on: '2026-01-01', ends_on: null })),
  fee_invoice_balances: invoices as unknown[], enrolment_pauses: [],
});
const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, { ...data, tables: { ...tables(who), ...data.tables } }); await openMenu(page); await button(page, /Fees/).click(); await expect(page.getByTestId('v6-fees')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const paid = async (page: Page) => (await calls(page)).filter(c => c[0] === 'collect_student_fee');
const diya = (page: Page) => button(page, 'Confirm paid, Mira K, ₹2,000');
/** Confirm paid asks how the parent paid (QA-DEF-14606). */
const how = (page: Page, way = 'UPI') => page.getByTestId('v6-sheet').getByRole('button', { name: way, exact: true });

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who);
  await page.getByTestId('v6-fees').evaluate(() => document.querySelectorAll('[aria-label^="Confirm paid, "]').forEach(e => e.setAttribute('aria-label', 'Confirm paid'))); // the longer name is only for screen readers
  await same(page, browser, info, 'fees', who, { state: `S.kids=${JSON.stringify(five(who))};`, opens: OPENS });
});
test('Confirm paid records the money once, even on a double tap, and says so', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { collect_student_fee: '00000000-0000-4000-8000-000000000009' } });
  await page.evaluate(() => { const w = window as any, rows = w.__data.tables.fee_invoice_balances; const push = w.__calls.push.bind(w.__calls); w.__calls.push = (c: any) => { if (c[0] === 'collect_student_fee') rows.push({ ...rows[0], id: '00000000-0000-4000-8000-000000000003', enrolment_id: 'e3', student_name: 'Mira K' }); return push(c); }; });
  await diya(page).dblclick(); await how(page).dblclick(); await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible();
  await expect(diya(page)).toHaveCount(0); await expect(button(page, /Open Mira K’s fee record$/)).toBeVisible();
  const sent = await paid(page); expect(sent).toHaveLength(1);
  expect(sent[0][1]).toMatchObject({ target_academy: 'academy-test', target_enrolment: 'e3', month_start: '2026-12-01', expected_invoice: null, expected_fee: 200000, payment_amount: 200000, payment_date: '2026-12-21', payment_method: 'upi' });
});
for (const [way, method] of [['UPI', 'upi'], ['Cash', 'cash'], ['Bank transfer', 'bank'], ['Other', 'other']]) test(`paid by ${way}: the record says ${method} (QA-DEF-14606)`, async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { collect_student_fee: '00000000-0000-4000-8000-000000000009' } }); await diya(page).click(); await expect(page.getByText('How did Mira K’s family pay ₹2,000?', { exact: true })).toBeVisible(); expect(await paid(page)).toEqual([]);
  await how(page, way).click(); await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible(); expect((await paid(page)).map(c => c[1].payment_method)).toEqual([method]);
});
test('a double tap on a child low on the screen chooses no answer: the question stays (QA-DEF-14606)', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { collect_student_fee: '00000000-0000-4000-8000-000000000009' } }); await diya(page).click(); await expect(how(page, 'Cash')).toBeEnabled(); const cash = (await how(page, 'Cash').boundingBox())!; await page.goBack(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0);
  const row = (await diya(page).boundingBox())!; await page.mouse.click(row.x + row.width / 2, row.y + row.height / 2); await page.waitForTimeout(150); await page.mouse.click(cash.x + cash.width / 2, cash.y + cash.height / 2); await page.waitForTimeout(700); expect(await paid(page)).toEqual([]); await expect(how(page, 'Cash')).toBeEnabled();
});
test('a first fee saved for this month is asked for as soon as Fees is opened (QA-DEF-14012)', async ({ page }) => {
  // The server keeps the old fee until it is asked (apply_due_fee_plans); both stand here as it answers.
  const plan = (batch_id: string, monthly_fee_paise: number, effective_from: string) => ({ id: `${batch_id}-${effective_from}`, batch_id, monthly_fee_paise, effective_from });
  await openToday(page, SUBJECTS[0], { tables: { ...tables(SUBJECTS[0], []), batches: [{ id: 'b1', name: 'Beginners', room: '', monthly_fee_paise: 0, archived_at: null, instructor: '' }], fee_plan_versions: [plan('b1', 0, '2000-01-01'), plan('b1', 250000, '2026-12-01')] } });
  await page.evaluate(() => { const w = window as any, push = w.__calls.push.bind(w.__calls); w.__calls.push = (c: any) => { if (c[0] === 'apply_due_fee_plans') w.__data.tables.batches[0].monthly_fee_paise = 250000; return push(c); }; w.__data.rpcs.apply_due_fee_plans = 1; });
  await openMenu(page); await button(page, /Fees/).click(); await expect(button(page, 'Confirm paid, Mira K, ₹2,500')).toBeVisible(); expect((await calls(page)).filter(c => c[0] === 'apply_due_fee_plans')).toEqual([['apply_due_fee_plans', { target_academy: 'academy-test' }]]);
});
for (const from of ['2026-12-05', '2026-12-21'] as const) test(`a planned fee that did not start because another was typed: said, and used with one tap, from ${from} (P266)`, async ({ page }) => {
  const plan = (monthly_fee_paise: number, effective_from: string) => ({ id: `p-${effective_from}`, batch_id: 'b1', monthly_fee_paise, effective_from });
  await openToday(page, SUBJECTS[0], { rpcs: { set_fee_plan: 'p9' }, tables: { ...tables(SUBJECTS[0], []), batches: [{ id: 'b1', name: 'Beginners', room: '', monthly_fee_paise: 150000, archived_at: null, instructor: '' }], fee_plan_versions: [plan(0, '2000-01-01'), plan(300000, from)] } });
  // The server: a plan from today counts at once; one that is planned from today already changes nothing (202612171100), so then the class's own fee is saved.
  await page.evaluate(() => { const w = window as any, inner = w.fetch, push = w.__calls.push.bind(w.__calls), t = w.__data.tables; w.__calls.push = (c: any) => { if (c[0] === 'set_fee_plan' && !t.fee_plan_versions.some((p: any) => p.effective_from === c[1].from_day)) { t.batches[0].monthly_fee_paise = c[1].new_fee_paise; t.fee_plan_versions.push({ id: 'p9', batch_id: 'b1', monthly_fee_paise: c[1].new_fee_paise, effective_from: c[1].from_day }); } return push(c); };
    w.fetch = async (i: any, o: any) => { const u = String(i.url ?? i); if (o?.method === 'PATCH' && u.includes('/batches')) { const body = JSON.parse(o.body); w.__patched = [u, body]; Object.assign(t.batches[0], body); return new Response(JSON.stringify([{ id: 'b1' }]), { status: 200, headers: { 'Content-Type': 'application/json' } }); } return inner(i, o); }; });
  await openMenu(page); await button(page, /Fees/).click(); const line = page.getByText('The planned fee of ₹3,000 for Beginners is not in use.', { exact: true }); await expect(line).toBeVisible(); await expect(button(page, 'Confirm paid, Mira K, ₹1,500')).toBeVisible();
  await button(page, 'Use the planned fee').dblclick(); await expect(button(page, 'Confirm paid, Mira K, ₹3,000')).toBeVisible(); await expect(line).toHaveCount(0); const planned = (await calls(page)).filter(c => c[0] === 'set_fee_plan'), patched = await page.evaluate(() => (window as any).__patched ?? null);
  if (from === '2026-12-05') { expect(planned.map(c => c[1])).toMatchObject([{ target_batch: 'b1', new_fee_paise: 300000, from_day: '2026-12-21' }]); expect(patched).toBeNull(); } else { expect(planned).toEqual([]); expect(patched[1]).toEqual({ monthly_fee_paise: 300000 }); expect(patched[0]).toContain('monthly_fee_paise=eq.150000'); }
});
const typed = (from: string, fee = 150000): Data => ({ rpcs: { set_fee_plan: 'p9' }, tables: { ...tables(SUBJECTS[0], []), batches: [{ id: 'b1', name: 'Beginners', room: '', monthly_fee_paise: fee, archived_at: null, instructor: '' }], fee_plan_versions: [{ id: 'p0', batch_id: 'b1', monthly_fee_paise: 200000, effective_from: '2000-01-01' }, { id: 'p1', batch_id: 'b1', monthly_fee_paise: 300000, effective_from: from }] } });
for (const from of ['2026-12-05', '2026-12-21'] as const) test(`the typed fee is kept: it is the plan from today, and the line is gone, from ${from}`, async ({ page }) => {
  await open(page, SUBJECTS[0], typed(from)); const line = page.getByText(/^The planned fee of/); await expect(line).toBeVisible();
  // As the server: the day's plan is made, or corrected (202612171100).
  await page.evaluate(() => { const w = window as any, push = w.__calls.push.bind(w.__calls), t = w.__data.tables; w.__calls.push = (c: any) => { if (c[0] === 'set_fee_plan') { t.fee_plan_versions = t.fee_plan_versions.filter((p: any) => p.effective_from !== c[1].from_day); t.fee_plan_versions.push({ id: 'p9', batch_id: 'b1', monthly_fee_paise: c[1].new_fee_paise, effective_from: c[1].from_day }); } return push(c); }; });
  await button(page, 'Keep ₹1,500').dblclick(); await expect(line).toHaveCount(0); await expect(button(page, 'Confirm paid, Mira K, ₹1,500')).toBeVisible();
  expect((await calls(page)).filter(c => c[0] === 'set_fee_plan').map(c => c[1])).toMatchObject([{ target_batch: 'b1', new_fee_paise: 150000, from_day: '2026-12-21' }]);
});
for (const [answer, paise] of [['Use the planned fee', 300000], ['Keep ₹1,500', 150000]] as const) test(`${answer}, on a server that does it in one step: one request with the fee that was shown (202612253400, P308)`, async ({ page }) => {
  const data = typed('2026-12-05'); await open(page, SUBJECTS[0], { ...data, rpcs: { ...data.rpcs, settle_fee_plan: 'p9' } }); await button(page, answer).dblclick();
  await expect.poll(async () => (await calls(page)).filter(c => /fee_plan$/.test(c[0]))).toMatchObject([['settle_fee_plan', { target_batch: 'b1', seen_fee_paise: 150000, new_fee_paise: paise, from_day: '2026-12-21' }]]);
});
test('no fee at all cannot be a plan, so it is not offered to keep', async ({ page }) => { await open(page, SUBJECTS[0], typed('2026-12-05', 0)); await expect(button(page, 'Use the planned fee')).toBeVisible(); await expect(button(page, /^Keep/)).toHaveCount(0); });
for (const answer of ['Use the planned fee', 'Keep ₹1,500']) test(`${answer}: the fee was changed on another phone meanwhile, so nothing is saved and the list shows it (P267)`, async ({ page }) => {
  await open(page, SUBJECTS[0], typed('2026-12-05')); await page.evaluate(() => { (window as any).__data.tables.batches[0].monthly_fee_paise = 180000; });
  await button(page, answer).click(); await expect(page.getByText(/^We could not check that/)).toBeVisible(); await expect(button(page, 'Confirm paid, Mira K, ₹1,800')).toBeVisible(); expect((await calls(page)).filter(c => c[0] === 'set_fee_plan')).toEqual([]);
});
test('the planned fee could not be saved: said, and the line stays', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { set_fee_plan: { fail: 500 } }, tables: { batches: [{ id: 'b1', name: 'Beginners', room: '', monthly_fee_paise: 150000, archived_at: null, instructor: '' }], fee_plan_versions: [{ id: 'p0', batch_id: 'b1', monthly_fee_paise: 0, effective_from: '2000-01-01' }, { id: 'p1', batch_id: 'b1', monthly_fee_paise: 300000, effective_from: '2026-12-05' }] } });
  await button(page, 'Use the planned fee').click(); await expect(page.getByText('We could not check that the planned fee was saved. The list shows the fees as they are now.', { exact: true })).toBeVisible(); await expect(button(page, 'Use the planned fee')).toBeEnabled();
});
test('closing the question marks nothing', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { collect_student_fee: '00000000-0000-4000-8000-000000000009' } }); await diya(page).click(); await expect(how(page)).toBeEnabled(); await page.goBack(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); await expect(page.getByTestId('v6-fees')).toBeVisible(); await expect(diya(page)).toBeEnabled(); expect(await paid(page)).toEqual([]);
});
for (const [size, width] of [['S', 390], ['L', 320]] as const) test(`the question is whole, ${size} text at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[0], { size } as never); await diya(page).click(); for (const way of ['UPI', 'Cash', 'Bank transfer', 'Other']) { const b = (await how(page, way).boundingBox())!; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(width); expect(b.y + b.height).toBeLessThanOrEqual(812); }
});
test('a lost answer is never called paid; trying again sends the very same request', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { collect_student_fee: { fail: 500 } } });
  await diya(page).click(); await how(page).click(); await expect(page.getByText(/could not check that the last payment was saved/)).toBeVisible();
  await expect(page.getByText('Marked paid by you')).toHaveCount(0); await expect(diya(page)).toBeDisabled();
  await page.evaluate(() => { (window as any).__data.rpcs.collect_student_fee = '00000000-0000-4000-8000-000000000009'; });
  await button(page, 'Try again').click(); await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible();
  const sent = await paid(page); expect(sent.length).toBeGreaterThanOrEqual(2); for (const s of sent) expect(s[1]).toEqual(sent[0][1]);
});
test('an unfinished reversal from the full records is never repeated or called a payment here', async ({ page }) => {
  await page.addInitScript(() => { // as src/auth/storage.ts writes it: a manifest and one chunk
    const key = 'parentplus.coach.fee-pending.v1.00000000-0000-0000-0000-000000000001.academy-test';
    sessionStorage.setItem(`${key}.g1.0`, encodeURIComponent(JSON.stringify({ version: 1, owner: '00000000-0000-0000-0000-000000000001', academy: 'academy-test', operation: { kind: 'reverse', id: 'r1', invoice: 'i1', payment: 'p1', reason: 'Fictional' } })));
    sessionStorage.setItem(key, JSON.stringify({ version: 1, generation: 'g1', count: 1 }));
  });
  await open(page); await expect(page.getByText(/A change in your fee records is not finished/)).toBeVisible();
  await expect(button(page, 'Try again')).toHaveCount(0); await expect(diya(page)).toBeDisabled();
  await button(page, 'Open fee records').click(); await expect(page.getByTestId('v6-fees')).toHaveCount(0); expect((await calls(page)).filter(c => /fee_payment|collect_student_fee/.test(c[0]))).toEqual([]);
});
test('a part-paid fee asks only for what is left, with its own invoice', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { fee_invoice_balances: [invoice(0, 'Aarav', { paid_paise: 50000, balance_paise: 150000 })] }, rpcs: { collect_student_fee: '00000000-0000-4000-8000-000000000000' } });
  await expect(page.getByText('₹1,500 · Due', { exact: true })).toBeVisible(); await button(page, 'Confirm paid, Aarav, ₹1,500').click(); await how(page).click();
  await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible();
  expect((await paid(page))[0][1]).toMatchObject({ expected_invoice: '00000000-0000-4000-8000-000000000000', expected_fee: 200000, payment_amount: 150000 });
});
test('a class without a fee is never "Paid" and offers nothing to confirm', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { fee_invoice_balances: [], batches: [{ id: 'b1', name: 'Beginners', monthly_fee_paise: 0, archived_at: null }] } });
  await expect(page.getByText('No fee this month')).toHaveCount(5); await expect(page.getByText('Paid', { exact: true })).toHaveCount(0); await expect(button(page, /^Confirm/)).toHaveCount(0);
});
test('two children with the same name are told apart by class', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { fee_invoice_balances: [], students: [{ id: 'k0', name: 'Kabir', archived_at: null }, { id: 'k1', name: 'Kabir', archived_at: null }], enrolments: [{ id: 'e0', batch_id: 'b1', student_id: 'k0', starts_on: '2026-01-01', ends_on: null }, { id: 'e1', batch_id: 'b2', student_id: 'k1', starts_on: '2026-01-01', ends_on: null }] } });
  await expect(page.getByText('₹2,000 · Due · Beginners')).toBeVisible(); await expect(page.getByText('₹2,000 · Due · Intermediate')).toBeVisible();
});
test('no students: V6’s empty card, and it opens Add students', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], { tables: { students: [], enrolments: [], fee_invoice_balances: [] } });
  await same(page, browser, info, 'fees', SUBJECTS[0], { state: 'S.kids=[];', opens: OPENS });
  await button(page, 'Add students').click(); await expect(page.getByTestId('v6-fees')).toHaveCount(0);
});
test('children in no class are listed as such, and "Add students first" is not said (QA-DEF-13391)', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { enrolments: [], fee_invoice_balances: [], student_contacts: [], feedback_facts: [] }, rpcs: { get_coach_families: [] } });
  await expect(page.getByText('Not in a class yet', { exact: true })).toHaveCount(5); await expect(page.getByText('Add students first.')).toHaveCount(0); await expect(button(page, /^Confirm/)).toHaveCount(0);
  await button(page, 'Aarav, Not in a class yet').click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await expect(page.getByText('Aarav', { exact: true }).first()).toBeVisible();
});
for (const [size, width] of [['L', 320], ['M', 390], ['S', 430]] as const) test(`one of five in a class: that child owes, the other four are listed too, ${size} text at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[0], { size, tables: { enrolments: [{ id: 'e0', batch_id: 'b1', student_id: 'k0', starts_on: '2026-01-01', ends_on: null }], fee_invoice_balances: [] } });
  await expect(button(page, /^Confirm/)).toHaveCount(1); await expect(page.getByText('Not in a class yet', { exact: true })).toHaveCount(4); await fits(page, 'fees');
});
test('fees that cannot be read say so, and trying again recovers', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { fee_invoice_balances: { fail: 500 } } });
  await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('No fees yet')).toHaveCount(0);
  await page.evaluate(() => { (window as any).__data.tables.fee_invoice_balances = []; }); await page.getByTestId('v6-error').getByRole('button').click();
  await expect(button(page, /^Confirm/)).toHaveCount(5);
});
test('a staff coach has no way to fees, and none is asked for', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { role: 'coach', tables: tables(SUBJECTS[0]) }); await openMenu(page);
  await expect(button(page, /Fees/)).toHaveCount(0); await expect(page.getByText(/₹2,000/)).toHaveCount(0);
});
test('a paid row opens the full records, where a mistake is corrected', async ({ page }) => {
  await open(page); await button(page, /Open Aarav’s fee record$/).click(); await expect(page.getByTestId('v6-fees')).toHaveCount(0);
});
for (const [size, width] of [['S', 320], ['L', 320], ['L', 430]] as const) test(`${size} text fits a ${width}-wide phone`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[0], { size }); await fits(page, 'fees');
});
// P280 finding 6: an admin may confirm fees, and may not add students.
test('no fees yet, admin: no "Add students", which the database would refuse', async ({ page }) => {
  await open(page, SUBJECTS[0], { role: 'admin', tables: { students: [], enrolments: [] } }); await expect(page.getByText('When the owner adds students, their fees appear here.', { exact: true })).toBeVisible();
  await expect(button(page, 'Add students')).toHaveCount(0); await button(page, 'Back to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
// QA-DEF-13328: offline, the answer and the list fail together.
test('Confirm paid offline says it is not known, holds the other buttons, and Try again finishes it', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { collect_student_fee: { fail: 500 } } }); const fail = (on: boolean) => page.evaluate(v => { const t = (window as any).__data.tables; if (v) { (window as any).__kept = t.fee_invoice_balances; t.fee_invoice_balances = { fail: 500 }; } else t.fee_invoice_balances = (window as any).__kept; }, on);
  await fail(true); await diya(page).click(); await how(page).click(); await expect(page.getByText(/could not check that the last payment was saved/)).toBeVisible(); await expect(diya(page)).toBeDisabled(); await expect(page.getByText(/could not be saved on your phone/)).toHaveCount(0);
  await fail(false); await page.evaluate(() => { (window as any).__data.rpcs.collect_student_fee = '00000000-0000-4000-8000-000000000009'; }); await button(page, 'Try again').click();
  await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible(); await expect(page.getByText(/could not check/)).toHaveCount(0); const sent = await paid(page); for (const s of sent) expect(s[1]).toEqual(sent[0][1]);
});
