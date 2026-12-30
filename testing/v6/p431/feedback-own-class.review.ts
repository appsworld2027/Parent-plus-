// P431, independent review of #968, 29 Dec 2026. Written from the requirement: Feedback, To parents, never starts with or offers another coach's class; "not known" is not "nobody". Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { BATCH, KID, SESSIONS, SUBJECTS, at, button, people, signIn, tab, uuid } from '../studentsBackend';
test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } });
const WHO = SUBJECTS[0], ADV = uuid(32), row = people(WHO).batches![0] as object;
const early = { ...SESSIONS[4], id: uuid(70), batch_id: ADV, starts_at: at('2026-12-23', '17:25'), ends_at: at('2026-12-23', '18:25') };
const coach = (...batch_ids: string[]) => ({ user_id: 'other', role: 'coach', batch_ids, granted_at: null });
/** Beginners (six children) and Advanced (Rohan), which another coach may teach and has just started. */
const two = (extra: object = {}) => { const p = people(WHO); return { ...p, batches: [{ ...row, id: ADV, name: 'Advanced' }, row], class_sessions: [...SESSIONS, early], class_runs: [{ session_id: early.id, started_at: at('2026-12-23', '17:19'), ended_at: null }], enrolments: [...p.enrolments!, { id: uuid(300), student_id: KID(5), batch_id: ADV, starts_on: '2026-01-01', ends_on: null }], ...extra }; };
const about = (page: Page, name: string) => page.getByText(new RegExp(`^${name} · |^${name}$`)), box = (page: Page) => page.locator('textarea');
const again = (page: Page) => page.getByTestId('v6-error').getByRole('button', { name: 'Try again', exact: true });
const write = async (page: Page, words: string) => { await button(page, '⌨ Type').click(); await box(page).fill(words); };
const offOn = async (page: Page) => { await page.context().setOffline(true); await page.waitForTimeout(300); await page.context().setOffline(false); await page.waitForTimeout(3500); };
/** From the child's own page, never the bottom bar. */
const toChild = async (page: Page) => { const b = page.locator('main').getByRole('button', { name: /^(?!Feedback$).*feedback/i }).first(); await expect(b).toBeVisible(); await b.click(); await expect(page.getByTestId('v6-feedback')).toBeVisible(); };
const staff = (page: Page, lines: object[]) => page.evaluate(l => { (window as any).__data.academy_staff = l; }, lines);

test('R1 the own class without any class date yet still comes before another coach’s running class', async ({ page }) => {
  await signIn(page, WHO, { data: two({ class_sessions: [early], academy_staff: [coach(ADV)] }) }); await tab(page, 'Feedback'); await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(about(page, 'Advanced')).toHaveCount(0);
});
test('R2 no class of their own: none is offered, the next step works, and Back stands on the same page', async ({ page }) => {
  await signIn(page, WHO, { data: two({ academy_staff: [coach(ADV), { ...coach(BATCH), user_id: 'third' }] }) }); await tab(page, 'Feedback'); await expect(page.getByTestId('v6-empty')).toBeVisible();
  await expect(about(page, 'Advanced')).toHaveCount(0); await expect(about(page, 'Beginners')).toHaveCount(0); await expect(button(page, 'Preview message')).toHaveCount(0); await page.getByTestId('v6-empty').getByRole('button').click(); await expect(page.getByTestId('v6-students')).toBeVisible(); await tab(page, 'Feedback'); await expect(page.getByTestId('v6-empty')).toBeVisible();
});
test('R3 the staff list never answers: within ten seconds the page says so, and no class is offered', async ({ page }) => {
  await page.route('**/*', r => r.fallback()); await signIn(page, WHO, { data: two({ academy_staff: [coach(ADV)] }) });
  await page.evaluate(() => { const f = window.fetch; (window as any).__hang = true; window.fetch = (i: any, o?: any) => (String(i?.url ?? i).includes('/academy_staff') && (window as any).__hang ? new Promise(() => undefined) : f(i, o)); });
  await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Feedback' }).click(); await page.waitForTimeout(1500); await page.getByTestId('v6-feedback').getByRole('button', { name: 'To parents', exact: true }).click({ timeout: 10_000 }); await expect(about(page, 'Advanced')).toHaveCount(0); await expect(page.getByTestId('v6-loading')).toHaveCount(0, { timeout: 10_000 }); await expect(about(page, 'Advanced')).toHaveCount(0);
});
test('R4 the class is handed over while words are being typed: they never stand under another class, and are there again through the child', async ({ page }) => {
  await signIn(page, WHO, { data: people(WHO) }); await tab(page, 'Feedback'); await button(page, 'Aarav').click(); await write(page, 'My own words'); await staff(page, [coach(BATCH)]); await offOn(page);
  await expect(page.getByTestId('v6-empty')).toBeVisible(); await expect(button(page, 'Preview message')).toHaveCount(0);
  await page.getByTestId('v6-empty').getByRole('button').click(); await page.getByText('Aarav', { exact: true }).first().click(); await toChild(page); await expect(box(page)).toHaveValue('My own words'); await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true');
});
test('R5 two own classes, the one being written about is handed over: its words do not move to the other class', async ({ page }) => {
  await signIn(page, WHO, { data: two({ academy_staff: [] }) }); await tab(page, 'Feedback'); await expect(about(page, 'Advanced').first()).toBeVisible(); await write(page, 'For Advanced only'); await staff(page, [coach(ADV)]); await offOn(page);
  await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(page.getByText('For Advanced only')).toHaveCount(0); if (await box(page).count()) await expect(box(page)).toHaveValue('');
});
test('R6 the connection goes while the page is open: the page and the words stay', async ({ page }) => {
  await signIn(page, WHO, { data: two({ academy_staff: [coach(ADV)] }) }); await tab(page, 'Feedback'); await write(page, 'Still here'); await page.evaluate(() => { (window as any).__broken = ['academy_staff', 'batches', 'students']; }); await offOn(page); await expect(box(page)).toHaveValue('Still here'); await expect(about(page, 'Beginners').first()).toBeVisible();
  await tab(page, 'Students'); await tab(page, 'Feedback'); await expect(box(page)).toHaveValue('Still here');
});
test('R7 a child in the own and in another coach’s running class: the own one; Preview and Edit keep class, child and words', async ({ page }) => {
  await signIn(page, WHO, { data: two({ academy_staff: [coach(ADV)] }) }); await tab(page, 'Students'); await page.getByText('Rohan', { exact: true }).first().click(); await toChild(page); await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(about(page, 'Advanced')).toHaveCount(0);
  await write(page, 'Good work today'); await button(page, 'Preview message').click(); await expect(page.getByText('Good work today.', { exact: true })).toBeVisible(); await button(page, /Edit/).first().click(); await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(button(page, 'Rohan')).toHaveAttribute('aria-pressed', 'true'); await expect(box(page)).toHaveValue(/Good work today/);
});
test('R8 an administrator teaches no class and is given an empty staff list by the database: no coach’s class is offered as theirs', async ({ page }) => {
  await signIn(page, WHO, { role: 'admin', data: two({ academy_staff: [], 'rpc staff_role': ['admin'] }) }); await tab(page, 'Feedback'); await expect(about(page, 'Advanced')).toHaveCount(0); await expect(about(page, 'Beginners')).toHaveCount(0); await expect(button(page, 'Preview message')).toHaveCount(0);
});
test('R9 an invited coach: only the class given to them, with the staff list and without', async ({ page }) => {
  await signIn(page, WHO, { role: 'coach', data: people(WHO, { 'rpc staff_role': ['coach'], 'rpc staff_batch_list': [[row]] }) }); await tab(page, 'Feedback'); await expect(about(page, 'Beginners').first()).toBeVisible(); await page.evaluate(() => { (window as any).__broken = ['academy_staff']; }); await tab(page, 'Students'); await tab(page, 'Feedback'); await expect(about(page, 'Beginners').first()).toBeVisible();
});
test('R10 not known, and a child in two classes: none is chosen; the way on works once the list is there', async ({ page }) => {
  await signIn(page, WHO, { fail: ['academy_staff'], data: two({ academy_staff: [coach(ADV)] }) }); await tab(page, 'Students'); await page.getByText('Rohan', { exact: true }).first().click(); await toChild(page); await expect(again(page)).toBeVisible(); await expect(about(page, 'Advanced')).toHaveCount(0);
  await page.evaluate(() => { (window as any).__broken = []; }); await again(page).click(); await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(button(page, 'Rohan')).toHaveAttribute('aria-pressed', 'true');
});
test('R11 an administrator still reaches a family through the child', async ({ page }) => {
  await signIn(page, WHO, { role: 'admin', data: two({ academy_staff: [], 'rpc staff_role': ['admin'] }) }); await tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).first().click(); await toChild(page); await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true');
});
test('R12 a recording waits without a connection and the class is handed over before it is back: the recording is not lost', async ({ page }) => {
  await signIn(page, WHO, { data: people(WHO) }); await tab(page, 'Feedback'); await button(page, /Voice/).first().click(); await button(page, 'Record feedback').click(); await expect(button(page, 'Stop recording')).toBeVisible(); await page.waitForTimeout(500); await page.context().setOffline(true); await button(page, 'Stop recording').click(); await expect(page.getByText(/Your recording waits here/)).toBeVisible();
  await staff(page, [coach(BATCH)]); await page.context().setOffline(false); await page.waitForTimeout(3500); await expect(page.getByText(/Your recording waits here/)).toBeVisible();
});
test('R13 as R12, with a second own class that begins meanwhile', async ({ page }) => {
  await signIn(page, WHO, { data: people(WHO) }); await tab(page, 'Feedback'); await button(page, /Voice/).first().click(); await button(page, 'Record feedback').click(); await expect(button(page, 'Stop recording')).toBeVisible(); await page.waitForTimeout(500); await page.context().setOffline(true); await button(page, 'Stop recording').click(); await expect(page.getByText(/Your recording waits here/)).toBeVisible();
  await page.evaluate(d => { Object.assign((window as any).__data, d); }, two() as any); await page.context().setOffline(false); await page.waitForTimeout(3500); await expect(page.getByText(/Your recording waits here/)).toBeVisible();
});
