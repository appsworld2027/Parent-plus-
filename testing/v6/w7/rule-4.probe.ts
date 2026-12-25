// Lane RULE: feedback names, growth, settings, search for removed things, look on a second device.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, watch, SHOTS } from './real';
const D = '/tmp/claude-0/s/088294314898/scratchpad/rule/';
test('rule d', async ({ page, browser }) => {
  const log = watch(page), email = readFileSync(D + 'a.txt', 'utf8');
  const step = async (name: string, f: () => Promise<unknown>, n = 420) => { try { await f(); } catch (e) { console.log('!!', name, String(e).slice(0, 200)); } await page.waitForTimeout(800); await page.screenshot({ path: `${SHOTS}rule-${name}.png` });
    const w = await page.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ')); console.log(`## ${name}: ${w.slice(0, n)}`); if (/make-?up/i.test(w)) console.log('   MAKE-UP FOUND'); if (log.length) console.log('   E:', log.splice(0).join(' || ')); };
  const tab = (n: string) => b(page, new RegExp(`${n}$`)).last().click(), back = () => b(page, 'Back').click();
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 25000 }); await page.getByText('Personalize').first().waitFor({ timeout: 15000 });
  for (const [n, m, who] of [['fb-om', 'Om was great today', 'Whole group'], ['fb-anand', 'Anand was great today', 'Whole group'], ['fb-child', 'Drew a circle with Anand', 'Mira Shah']]) {
    await tab('Feedback'); await step(`d-${n}`, async () => { await b(page, /Type$/).click(); await page.getByText(who, { exact: true }).first().click(); await page.locator('textarea').first().fill(m); await b(page, 'Preview message').click(); });
    await step(`d-${n}-sent`, () => b(page, 'Approve and send').click(), 600); if (await b(page, 'Back').isVisible().catch(() => false)) await back(); else await b(page, /Today/).first().click().catch(() => {}); }
  await tab('Today'); await page.getByText('Personalize').first().waitFor();
  await step('d-growth', () => b(page, /^Growth/).click()); await step('d-glance', () => b(page, /AT A GLANCE|at a glance/i).first().click(), 500); await back();
  await step('d-observe', () => b(page, /observations/).first().click(), 500); await back(); await step('d-sim', () => b(page, /simulator/).first().click(), 700); await back(); await step('d-opps', () => b(page, /opportunities/).first().click(), 700); await back();
  await tab('Today'); await step('d-menu', () => b(page, 'Menu').click(), 900); await step('d-settings', () => b(page, /Settings/).first().click(), 500);
  // second device
  await tab('Today'); await b(page, 'Personalize your Profile').first().click(); await step('d-look', async () => { await b(page, 'Ink Night').or(page.getByText('Ink Night')).first().click(); await b(page, 'Professional').click(); await b(page, 'Large').click(); await page.waitForTimeout(1500); }, 60);
  const other = await browser.newContext({ viewport: { width: 390, height: 812 } }), p2 = await other.newPage(); await signIn(p2, email); await p2.getByText('Personalize').first().waitFor({ timeout: 25000 }); await p2.waitForTimeout(1500); await p2.screenshot({ path: `${SHOTS}rule-d-device2.png` }); console.log('device 2:', (await p2.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | '))).slice(0, 200));
});
