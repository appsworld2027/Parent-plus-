// P452, independent review of #968 and #973, 29 Dec 2026. Written from the rule: words and recordings are never lost, a coach's own class is found, offline too, and another coach's is never offered by itself. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { BATCH, SUBJECTS, at, button, people, signIn, tab } from '../studentsBackend';
import { openToday, SUBJECTS as WHOS } from '../w6-support';
test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } });
const WHO = SUBJECTS[0], heard = 'Mira did really well today.', words = { 'fn review-words': [{ text: heard, parts: [{ at: 0, text: heard }] }] };
const about = (page: Page, name: string) => page.getByText(new RegExp(`^${name} · |^${name}$`)), box = (page: Page) => page.locator('textarea'), waits = (page: Page) => page.getByText(/Your recording waits here/);
const now = (page: Page, d: object) => page.evaluate(x => { Object.assign((window as any).__data, x); }, d as any), others = { academy_staff: [{ user_id: 'other', role: 'coach', batch_ids: [BATCH], granted_at: null }] };
const off = (page: Page) => page.context().setOffline(true), back = async (page: Page) => { await page.context().setOffline(false); await page.waitForTimeout(3500); };
const record = async (page: Page) => { await signIn(page, WHO, { data: people(WHO, words) }); await tab(page, 'Feedback'); await button(page, /Voice/).first().click(); await button(page, 'Record feedback').click(); await expect(button(page, 'Stop recording')).toBeVisible(); await page.waitForTimeout(400); };
const toChild = async (page: Page, name: string) => { await tab(page, 'Students'); await page.getByText(name, { exact: true }).first().click(); const b = page.locator('main').getByRole('button', { name: /^(?!Feedback$).*feedback/i }).first(); await b.click(); await expect(page.getByTestId('v6-feedback')).toBeVisible(); };

test('E1 the own class is found without a connection, and what was typed is there', async ({ page }) => {
  await signIn(page, WHO, { data: people(WHO) }); await tab(page, 'Feedback'); await button(page, 'Aarav').click(); await button(page, '⌨ Type').click(); await box(page).fill('Typed before'); await tab(page, 'Home'); await off(page); await tab(page, 'Feedback');
  await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(box(page)).toHaveValue('Typed before'); await box(page).fill('Typed without a connection'); await tab(page, 'Home'); await tab(page, 'Feedback'); await expect(box(page)).toHaveValue('Typed without a connection');
});
test('E2 spoken words, then another coach takes on the class: Preview shows them, and after Back they are found through a child', async ({ page }) => {
  await record(page); await button(page, 'Stop recording').click(); await expect(page.getByText(`“${heard}”`)).toBeVisible(); await now(page, others); await off(page); await page.waitForTimeout(300); await back(page);
  await button(page, 'Preview message').click(); await expect(page.getByText(/did really well today/).first()).toBeVisible(); await button(page, 'Back').click(); await expect(page.getByTestId('v6-feedback')).toBeVisible();
  if (!await page.getByText(/did really well today/).count()) { await toChild(page, 'Aarav'); await button(page, 'Whole group').click(); if (!await page.getByText(/did really well today/).count()) await button(page, /Voice/).first().click(); } await expect(page.getByText(/did really well today/).first()).toBeVisible();
});
test('E3 spoken words, the class handed over, the coach goes Home: the words are found again through a child', async ({ page }) => {
  await record(page); await button(page, 'Stop recording').click(); await expect(page.getByText(`“${heard}”`)).toBeVisible(); await now(page, others); await off(page); await page.waitForTimeout(300); await back(page); await tab(page, 'Home'); await tab(page, 'Feedback'); await expect(page.getByTestId('v6-empty')).toBeVisible();
  await toChild(page, 'Aarav'); await button(page, 'Whole group').click(); await button(page, /Voice/).first().click(); await expect(page.getByText(/did really well today/).first()).toBeVisible();
});
test('E4 a recording waits: another child is tapped, the list is read again twice, and it still waits', async ({ page }) => {
  await record(page); await off(page); await button(page, 'Stop recording').click(); await expect(waits(page)).toBeVisible(); await now(page, others); await back(page); await button(page, 'Aarav').click(); await expect(waits(page)).toBeVisible(); await off(page); await page.waitForTimeout(300); await back(page); await expect(waits(page)).toBeVisible(); await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true');
});
test('E5 typed words of one child and spoken ones: after Voice the typed ones are there', async ({ page }) => {
  await signIn(page, WHO, { data: people(WHO, words) }); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await box(page).fill('For the group'); await button(page, /Voice/).first().click(); await button(page, 'Record feedback').click(); await page.waitForTimeout(400); await button(page, 'Stop recording').click(); await expect(page.getByText(`“${heard}”`)).toBeVisible(); await button(page, '⌨ Type').click(); await expect(box(page)).toHaveValue('For the group');
});
const NOW = at('2026-12-21', '16:20'), live = (page: Page) => page.getByText(/Class in progress/);
test('H1 Home: the staff list never answers; within ten seconds Home stands, without a running class and with "Try again"', async ({ page }) => {
  await page.addInitScript(() => { const f = window.fetch; let mine: any; Object.defineProperty(window, 'fetch', { configurable: true, get: () => mine ?? f, set: v => { mine = (i: any, o?: any) => (String(i?.url ?? i).includes('/academy_staff') ? new Promise(() => undefined) : v(i, o)); } }); });
  await openToday(page, WHOS[0], { now: NOW }); await expect(page.getByTestId('v6-error')).toBeVisible({ timeout: 10_000 }); await expect(live(page)).toHaveCount(0);
});
test('H2 Home, own class running, the connection goes and Home is opened again: the class is still there', async ({ page }) => {
  await openToday(page, WHOS[0], { now: NOW }); await expect(live(page)).toBeVisible(); const bar = page.getByTestId('v6-bottombar'); await bar.getByRole('button', { name: 'Students', exact: true }).click(); await off(page); await bar.getByRole('button', { name: 'Home', exact: true }).click(); await page.waitForTimeout(3000); await expect(live(page)).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
});
test('H3 Home for an administrator: no coach’s running class with a Quick note into it', async ({ page }) => {
  await openToday(page, WHOS[0], { now: NOW, role: 'admin', tables: { academy_staff: [{ user_id: '00000000-0000-0000-0000-000000000001', role: 'admin', batch_ids: [], granted_at: null }] }, rpcs: { staff_role: 'admin' } }); await page.waitForTimeout(1500); await expect(page.getByTestId('v6-today')).toBeVisible();
  await expect(button(page, /Quick note/)).toHaveCount(0);
});
test('H4 Home, not known: a note from the bar is kept without a class', async ({ page }) => {
  await openToday(page, WHOS[0], { now: NOW, tables: { academy_staff: { fail: 500 } } }); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(live(page)).toHaveCount(0); await expect(button(page, /Quick note/)).toHaveCount(0); await expect(page.getByText('Next class', { exact: true })).toBeVisible();
});
