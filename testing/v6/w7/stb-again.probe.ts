// W7 round 2, lane STB: offline after a screen was already read, Try again while it still fails, the browser's own Back, and the empty screens, on the real local services.
import { test } from '@playwright/test';
import { b, onboard, sql } from './real';
import { OUT, keep, sheet, toast } from './stb-pop';
const API = 'https://127.0.0.1:54322/**';
test('again', async ({ page, context }) => {
  test.setTimeout(170000); const email = `stb${Date.now().toString(36)}x@example.test`;
  const tab = (n: string) => page.getByTestId('v6-bottombar').getByRole('button', { name: new RegExp(n) }).click(), menu = async (n: RegExp) => { await tab('Today'); await b(page, 'Menu').click(); await b(page, n).first().click(); };
  const say = async (name: string, wait = 900) => { await page.waitForTimeout(wait); await page.screenshot({ path: `${OUT}${name}.png` }); keep({ name, url: page.url(), ids: await page.evaluate(() => [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')).join(' ')).catch(() => ''), words: (await page.evaluate(() => document.body.innerText).catch(() => '')).replace(/\s*\n\s*/g, ' | ').slice(0, 330) }); };
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { keep({ name: n, error: String(e).replace(/\u001b\[\d+m/g, '').slice(0, 260) }); await page.screenshot({ path: `${OUT}${n}.png` }); } };
  await onboard(page, { email, name: 'Lata Nair', gender: 'Female', week: null }); await page.getByTestId('v6-today').waitFor();
  for (const [n, m] of [['a-growth-empty', /Growth/], ['a-academy', /Academy/], ['a-kit', /Marketing kit/], ['a-page', /Your page/]] as const) await step(n, async () => { await menu(m); await say(n); });
  for (const [n, m] of [['a-glance-empty', /at a glance/i], ['a-observe-empty', /schedule observations/], ['a-sim-empty', /growth simulator/]] as const) await step(n, async () => { await menu(/Growth/); await b(page, m).click(); await say(n); });
  await step('a-feedback-empty', async () => { await tab('Feedback'); await say('a-feedback-empty'); });
  await step('a-students', async () => { await tab('Students'); await b(page, /Add students$/).click(); await page.getByLabel('Student names').fill('Tara\nZubin'); await b(page, 'Add these students').click(); await page.getByText('Zubin', { exact: true }).waitFor(); });
  await step('a-fees-noclass', async () => { await menu(/Fees/); await say('a-fees-noclass'); });
  await step('a-offline-inplace', async () => { await tab('Students'); await page.getByText('Zubin', { exact: true }).waitFor(); await context.setOffline(true); await say('a-offline-inplace'); });
  await step('a-offline-student', async () => { await page.getByText('Zubin', { exact: true }).click(); await say('a-offline-student', 9000); });
  await step('a-offline-again', async () => { await tab('Students'); await say('a-offline-again', 9000); });
  await step('a-tryagain-offline', async () => { await b(page, 'Try again').click(); await say('a-tryagain-offline', 300); await context.setOffline(false); await say('a-online', 9000); });
  await step('a-back-sheet', async () => { await tab('Students'); await page.getByText('Zubin', { exact: true }).click(); await sheet(page, 'a-back-sheet', () => b(page, /^Connect .*parent/).click(), { back: true }); });
  await step('a-back', async () => { if (!page.url().startsWith('http')) { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); } await tab('Students'); await b(page, /Add students$/).click(); await page.getByLabel('Student names').fill('Typed name'); await page.goBack({ timeout: 4000 }).catch(() => undefined); await say('a-back'); });
});
