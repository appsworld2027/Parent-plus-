// Lane RULE: messages, names, timer, one next step, growth numbers, settings, look on a second device.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, dump, signIn, watch, SHOTS } from './real';
const D = '/tmp/claude-0/s/088294314898/scratchpad/rule/';
test('rule c', async ({ page, browser }) => {
  const log = watch(page), email = readFileSync(D + 'a.txt', 'utf8');
  const step = async (name: string, f: () => Promise<unknown>, full = false) => { try { await f(); } catch (e) { console.log('!!', name, String(e).slice(0, 200)); } await page.waitForTimeout(700); await page.screenshot({ path: `${SHOTS}rule-${name}.png` });
    const w = await page.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ')); console.log(`## ${name}: ${w.slice(0, full ? 900 : 420)}`); if (log.length) console.log('   E:', log.splice(0).join(' || ')); };
  const tab = (n: string) => b(page, new RegExp(`${n}$`)).last().click();
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 25000 }); await page.getByText('Personalize').first().waitFor({ timeout: 15000 });
  await step('c-today', async () => {}, true);
  const timer = () => page.getByRole('button', { name: 'Next class, open plan' }).innerText(); const t1 = await timer(); await page.waitForTimeout(3000); console.log('timer', t1.replace(/\n/g, ' '), '->', (await timer()).replace(/\n/g, ' '));
  await step('c-plan', () => b(page, 'Next class, open plan').click()); await b(page, 'Back').click();
  await tab('Classes'); await b(page, /^Mon /).first().click(); await page.waitForTimeout(400); await b(page, /Beginners, /).first().click();
  for (const [n, m] of [['mira', 'Mira was late today'], ['om', 'Om was late today and cried'], ['anand', 'Anand was late today']]) {
    await step(`c-bc-${n}`, async () => { await b(page, /^Send broadcast/).click(); await page.getByLabel('Your message').fill(m); });
    const go = b(page, 'Approve and send'); console.log('   approve enabled:', await go.isEnabled());
    if (n === 'om') { await go.click(); await page.waitForTimeout(1500); await page.screenshot({ path: `${SHOTS}rule-c-bc-sent.png` }); } else await b(page, 'Not now').click(); }
  await step('c-cancel', async () => { await b(page, /^Cancel the class/).click(); await page.getByLabel(/reason/i).fill('Om is ill today').catch(() => {}); }); await b(page, 'Not now').click().catch(() => {});
  await tab('Students'); await step('c-students', async () => {}, true);
  await step('c-dup', async () => { await b(page, /Add/).first().click(); await page.getByLabel('Student names').fill('Mira Shah\nZoya'); await b(page, 'Add these students').click(); });
  for (const [n, m] of [['fb-om', 'Om was great today'], ['fb-anand', 'Anand was great today']]) {
    await tab('Feedback').catch(() => {}); await step(`c-${n}`, async () => { await b(page, /Type$/).click(); await page.locator('textarea').first().fill(m); await b(page, /Review/).first().click(); }, true);
    await step(`c-${n}-sent`, () => b(page, 'Approve and send').click()); await b(page, /Back/).first().click().catch(() => {}); }
});
