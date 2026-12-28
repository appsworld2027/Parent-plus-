// QA-DEF-13390: a screen the coach read a moment ago stays readable without a connection, under V6's offline line. In memory only, nothing after sign-out.
import { expect, test, type Page } from '@playwright/test';
import * as identity from './identityFixture';
import { klass, line } from './memoryRows';
import { KIDS, at, button, calls, openMenu, openToday, type Data } from './w6-support';

const OFFLINE = '📡 You’re offline.', LOST = { timeout: 15_000 }; // the database library asks four times before it gives up
const FEE = { id: '00000000-0000-4000-8000-000000000001', academy_id: 'academy-test', enrolment_id: 'e0', billing_month: '2026-12-01', due_on: '2026-12-31', amount_paise: 200000, paid_paise: 0, balance_paise: 200000, excess_paise: 0, test_paise: 0, student_name: KIDS.drawing[0], batch_name: 'Beginners', credit_paise: 0, voided_at: null, voided_by: null, void_reason: null, created_at: '2026-12-01T03:00:00Z', created_by: '00000000-0000-0000-0000-000000000001', supersedes_id: null };
const DATA: Data = {
  tables: { visitor_requests: [{ id: 'r1', child_name: 'Priya’s child', guardian_phone: '9876543210', note: 'Is there a trial class on Saturday?', status: 'new', created_at: '2026-12-20T10:00:00Z', child_age: 6, parent_first_name: 'Priya' }], fee_invoice_balances: [FEE], feedback_facts: [], enrolment_pauses: [], fee_invoice_disputes: [], fee_payment_claims: [], student_contacts: [] },
  rpcs: { class_memory: [0, 1].map(i => klass({ id: `noted-${i}`, batch_id: 'b0', starts_at: `2026-12-1${i}T10:30:00Z`, ends_at: `2026-12-1${i}T11:30:00Z` }, { notes: [line({ section: 'student', student: `k${i}`, student_name: KIDS.drawing[i], body: 'Joined in well' })] })), v6_academy_members: [{ name: 'Meera Rao', role: 'owner', subject: null }, { name: 'Neha', role: 'coach', subject: 'phonetics' }], get_coach_families: KIDS.drawing.map((student_name, i) => ({ student_id: `k${i}`, student_name, status: i ? 'not_invited' : 'connected', link_id: i ? null : 'l0', request_id: null, held_count: 0, oldest_held_expires_at: null })) },
};
/** From now on a request really fails while the browser is offline. */
const real = (page: Page) => page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); w.__asked = 0; window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).includes('.supabase.co')) { if (!navigator.onLine || w.__cut) throw new TypeError('Failed to fetch'); w.__asked++; } return inner(i, o); }; });
const today = async (page: Page) => { await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Home', exact: true }).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); };
const read = async (page: Page, id: string, words: string | RegExp) => { await expect(page.getByTestId(`v6-${id}`).getByText(words).first()).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const SCREENS: [string, string | RegExp, (page: Page) => Promise<unknown>][] = [
  ['glance', 'Hours / year', async p => { await button(p, /^Growth/).click(); await button(p, /at a glance/i).click(); }],
  ['inbox', 'Is there a trial class on Saturday?', async p => { await openMenu(p); await button(p, /Enquiries/).click(); }],
  ['academy', 'Meera Rao · Owner', async p => { await openMenu(p); await button(p, /🏫 Academy/).click(); }],
  ['fees', /₹2,000/, async p => { await openMenu(p); await button(p, /₹ Fees/).click(); }],
  ['notif', /enquir/i, async p => { await button(p, 'Notifications').click(); }],
  ['student', /Joined in well/, async p => { await button(p, /Students$/).last().click(); await p.getByText(KIDS.drawing[0], { exact: true }).click(); }],
];
for (const [id, words, go] of SCREENS) test(`${id}: read, left, and opened again without a connection`, async ({ page, context }) => {
  await openToday(page, undefined, DATA); await real(page); await go(page); await read(page, id, words); await today(page);
  await context.setOffline(true); await go(page); await read(page, id, words); await expect(page.getByTestId('v6-offline')).toContainText('You’re offline');
  await today(page); await read(page, 'today', /./); // Today itself too
});
// QA-DEF-13524: Families connected and the fee records.
test('families connected: read, left, and opened again without a connection; disconnecting still needs the server', async ({ page, context }) => {
  const go = async () => { await SCREENS[5][2](page); await button(page, /Families connected/).click(); }, list = page.getByTestId('v6-families').getByText('1 of 6 families connected');
  await openToday(page, undefined, DATA); await real(page); await go(); await expect(list).toBeVisible(); await today(page); await context.setOffline(true); await go(); await expect(list).toBeVisible(); await expect(page.getByText(/could not be loaded/)).toHaveCount(0); await expect(page.getByTestId('v6-offline')).toContainText('You’re offline');
});
test('fee records: read, left, and opened again without a connection', async ({ page, context }) => {
  const go = async () => { await SCREENS[3][2](page); await button(page, /Open fee records and payment details$/).click(); }, row = page.locator('[data-testid=v6-more-fees]').getByRole('button', { name: `Open invoice for ${KIDS.drawing[0]}` });
  await openToday(page, undefined, DATA); await real(page); await go(); await expect(row).toBeVisible(); await today(page); await context.setOffline(true); await go(); await expect(row).toBeVisible(); await expect(page.getByText(/could not be loaded/)).toHaveCount(0); await expect(page.getByTestId('v6-offline')).toContainText('You’re offline');
});
// Who asks to join an academy stands beside the members (review P267 of #864).
test('academy: who asks to join is remembered too, nothing says that it could not be read, and it is read again when the connection returns', async ({ page, context }) => {
  const asks = (name: string) => [{ id: 'q1', coach_name: name, requested_at: '2026-12-21T00:00:00Z' }], go = SCREENS[2][2], body = page.getByTestId('v6-academy');
  await openToday(page, undefined, { ...DATA, rpcs: { ...DATA.rpcs, list_academy_link_requests: asks('Fictional Ravi') } }); await real(page); await go(page); await expect(body.getByText('Fictional Ravi', { exact: true })).toBeVisible(); await today(page);
  await context.setOffline(true); await go(page); await expect(body.getByText('Meera Rao · Owner')).toBeVisible(); await expect(body.getByText('Fictional Ravi', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
  await page.evaluate(a => { (window as any).__data.rpcs.list_academy_link_requests = a; }, asks('Fictional Dev')); await context.setOffline(false); await expect(body.getByText('Fictional Dev', { exact: true })).toBeVisible(); await expect(body.getByText('Fictional Ravi', { exact: true })).toHaveCount(0);
});
// P267's review of #821: one open record or family is read again too, not only the lists.
test('a fee record opened without a connection is read again when it returns', async ({ page, context }) => {
  const record = (over: object) => ({ get_fee_invoice: { invoice: { ...FEE, ...over }, payments: [] } }), row = page.locator('[data-testid=v6-more-fees]').getByRole('button', { name: `Open invoice for ${KIDS.drawing[0]}` }), body = page.getByTestId('v6-more-fees');
  await openToday(page, undefined, { ...DATA, rpcs: { ...DATA.rpcs, ...record({ due_on: '2026-12-10' }) } }); await real(page); await SCREENS[3][2](page); await button(page, /Open fee records and payment details$/).click(); await row.click(); await expect(body.getByRole('heading', { name: `${KIDS.drawing[0]} · 2026-12` })).toBeVisible(); await expect(button(page, 'Remind parent on WhatsApp')).toBeVisible();
  await context.setOffline(true); await today(page); await SCREENS[3][2](page); await button(page, /Open fee records and payment details$/).click(); await row.click(); await expect(body.getByText(/₹2,000/).first()).toBeVisible(); await expect(button(page, 'Remind parent on WhatsApp'), 'nothing goes to a parent from an old record').toHaveCount(0);
  await page.evaluate(r => { Object.assign((window as any).__data.rpcs, r); }, record({ due_on: '2026-12-10', paid_paise: 123400, balance_paise: 76600 })); await context.setOffline(false); await expect(body.getByText(/₹766/).first()).toBeVisible(); await expect(button(page, 'Remind parent on WhatsApp')).toBeVisible(); await expect(body.getByRole('heading', { name: `${KIDS.drawing[0]} · 2026-12` })).toBeVisible();
});
test('a family opened without a connection is read again when it returns', async ({ page, context }) => {
  const rpcs = { ...DATA.rpcs } as any, go = async () => { await SCREENS[5][2](page); await button(page, /Families connected/).click(); await page.getByTestId('v6-families').getByRole('button', { name: new RegExp(KIDS.drawing[0]) }).first().click(); };
  await openToday(page, undefined, { tables: { ...DATA.tables, parent_feedback_handoffs: [] }, rpcs }); await real(page); await go(); await expect(button(page, /^Disconnect/)).toBeVisible(); await today(page); await context.setOffline(true); await go(); await expect(button(page, /^Disconnect/)).toBeVisible();
  await page.evaluate(() => { const f = (window as any).__data.rpcs.get_coach_families[0]; f.status = 'left'; f.link_id = null; }); await context.setOffline(false); await expect(button(page, /^Disconnect/)).toHaveCount(0);
});
// Classes, Students and a lesson plan keep their last answer themselves: they too are read again when the connection returns.
for (const [id, name, change, go] of [['classes', 'Seniors', 'batches', async (p: Page) => { await button(p, /Classes$/).last().click(); }], ['students', 'Aarav Rao', 'students', async (p: Page) => { await button(p, /Students$/).last().click(); }]] as [string, string, string, (p: Page) => Promise<unknown>][]) test(`${id}: opened without a connection, read again when it returns`, async ({ page, context }) => {
  await openToday(page, undefined, DATA); await real(page); await go(page); await expect(page.getByTestId(`v6-${id}`)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await today(page); await context.setOffline(true); await go(page); await expect(page.getByTestId('v6-offline')).toBeVisible(); await page.waitForTimeout(9000); // the database library tries four times by itself; after that only the screen can ask again
  await page.evaluate(([t, n]) => { (window as any).__data.tables[t][0].name = n; }, [change, name]); await context.setOffline(false); await expect(page.getByTestId(`v6-${id}`).getByText(name).first()).toBeVisible();
});
test('Today, a class going on whose plan was never read: the card heals by itself when the connection returns', async ({ page, context }) => {
  await openToday(page, undefined, { ...DATA, now: at('2026-12-21', '16:20'), tables: { ...DATA.tables, session_plans: { fail: 500 } } }); await expect(page.getByTestId('v6-error')).toBeVisible(LOST); await context.setOffline(true);
  await page.evaluate(() => { (window as any).__data.tables.session_plans = []; }); await context.setOffline(false); await expect(page.getByTestId('v6-error')).toHaveCount(0);
});
// QA-DEF-13520: these keep their last answer themselves; an online coach whose reads get no answer is told that it is from before.
for (const [id, words, go] of [['classes', 'Beginners', async (p: Page) => { await button(p, /Classes$/).last().click(); }], ['students', KIDS.drawing[0], async (p: Page) => { await button(p, /Students$/).last().click(); }]] as [string, string, (p: Page) => Promise<unknown>][]) test(`${id}: shown from before while no read is answered, and it says so`, async ({ page }) => {
  await openToday(page, undefined, DATA); await real(page); await go(page); await read(page, id, words); await expect(page.getByTestId('v6-offline')).toHaveCount(0); await today(page); await page.evaluate(() => { (window as any).__cut = true; });
  await go(page); await read(page, id, words); await expect(page.getByTestId('v6-offline')).toHaveText('📡 No answer right now. This is what was there before.', LOST);
});
test('the coach’s own page: read, left, and opened again without a connection', async ({ page, context }) => {
  await identity.open(page); await real(page); await identity.go(page, 'page'); const words = (await page.getByTestId('v6-page').innerText()).split('\n').filter(l => l.length > 25)[0]; expect(words).toBeTruthy(); await today(page);
  await context.setOffline(true); await identity.go(page, 'page'); await read(page, 'page', words); await expect(page.getByTestId('v6-offline')).toBeVisible();
});
test('never read: the screen says so, and reads by itself when the connection returns', async ({ page, context }) => {
  await openToday(page, undefined, DATA); await real(page); await context.setOffline(true); await SCREENS[1][2](page); await expect(page.getByTestId('v6-error')).toBeVisible(LOST);
  await context.setOffline(false); await read(page, 'inbox', SCREENS[1][1]); await expect(page.getByText(OFFLINE, { exact: true })).toHaveCount(0);
});
test('shown from before, then online again: the new answer replaces it', async ({ page, context }) => {
  await openToday(page, undefined, DATA); await real(page); await SCREENS[1][2](page); await read(page, 'inbox', SCREENS[1][1]); await today(page); await context.setOffline(true); await SCREENS[1][2](page); await read(page, 'inbox', SCREENS[1][1]);
  await page.evaluate(() => { const r = (window as any).__data.tables.visitor_requests; r[0].note = 'And on Sunday?'; }); await context.setOffline(false); await read(page, 'inbox', 'And on Sunday?');
});
test('a phone that does not know it is offline: the lost read shows what was read, and the line says so', async ({ page }) => {
  await openToday(page, undefined, DATA); await real(page); await SCREENS[1][2](page); await read(page, 'inbox', SCREENS[1][1]); await today(page); await page.evaluate(() => { (window as any).__cut = true; });
  await SCREENS[1][2](page); await expect(page.getByText('Is there a trial class on Saturday?').first()).toBeVisible(LOST); await read(page, 'inbox', SCREENS[1][1]); await expect(page.getByTestId('v6-offline')).toHaveText('📡 No answer right now. This is what was there before.');
});
test('the server refuses: said, never hidden behind what was read before', async ({ page }) => {
  await openToday(page, undefined, DATA); await SCREENS[1][2](page); await read(page, 'inbox', SCREENS[1][1]); await today(page); await page.evaluate(() => { (window as any).__data.tables.visitor_requests = { fail: 500 }; });
  await SCREENS[1][2](page); await expect(page.getByTestId('v6-error')).toBeVisible();
});
test('fees: a payment confirmed without an answer is asked about again after leaving and coming back, and no other can be confirmed meanwhile', async ({ page, context }) => {
  await openToday(page, undefined, DATA); await real(page); await SCREENS[3][2](page); await read(page, 'fees', /₹2,000/); await context.setOffline(true);
  await button(page, /^Confirm paid, /).first().click(); await page.getByTestId('v6-sheet').getByRole('button', { name: 'UPI', exact: true }).click(); await expect(button(page, 'Try again')).toBeVisible(); await today(page); await SCREENS[3][2](page);
  await expect(button(page, 'Try again')).toBeVisible(); for (const b of await button(page, /^Confirm paid, /).all()) await expect(b).toBeDisabled(); expect((await calls(page)).filter(c => /payment/.test(c[0]))).toEqual([]);
});
test('nothing of it is on the device, and after signing out nothing is left', async ({ page, context }) => {
  await openToday(page, undefined, DATA); await real(page); await SCREENS[1][2](page); await read(page, 'inbox', SCREENS[1][1]); await today(page); await SCREENS[5][2](page); await read(page, 'student', SCREENS[5][1]);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toMatch(/trial class|9876543210|Aarav/); await today(page);
  await openMenu(page); await button(page, /Settings/).click(); await button(page, 'Sign out').click(); await expect(button(page, 'I already have an account')).toBeVisible();
  await button(page, 'I already have an account').click(); await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
  await context.setOffline(true); await SCREENS[1][2](page); await expect(page.getByTestId('v6-error')).toBeVisible(LOST); await expect(page.getByText('Is there a trial class on Saturday?')).toHaveCount(0);
});
test('QA-DEF-14006: a child not opened before: without a connection the error card stands there at once, and the page comes by itself when it returns', async ({ page, context }) => {
  await openToday(page, undefined, DATA); await real(page); await button(page, /Students$/).last().click(); await expect(page.getByText(KIDS.drawing[1], { exact: true })).toBeVisible(); await context.setOffline(true); await page.getByText(KIDS.drawing[1], { exact: true }).click();
  const body = page.getByTestId('v6-student'); await expect(body.getByTestId('v6-error')).toBeVisible({ timeout: 1500 }); await expect(page.getByRole('heading', { level: 1, name: KIDS.drawing[1] }), 'only the notes are missing: the rest of the page stands').toBeVisible();
  await context.setOffline(false); await expect(body.getByText(/Joined in well/)).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
});
