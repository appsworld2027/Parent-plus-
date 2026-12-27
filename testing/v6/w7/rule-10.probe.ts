// Lane RULE: adding a class from an empty day (V6-R-20 to 23), also on a national holiday and today.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, dump, signIn, watch } from './real';
const D = '/tmp/claude-0/s/088294314898/scratchpad/rule/';
test('rule add', async ({ page }) => {
  const log = watch(page), email = readFileSync(D + 'more.txt', 'utf8').split('\n').filter(l => l.startsWith('craft ')).pop()!.split(' ')[1];
  const step = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).slice(0, 250)); } const o = await dump(page, `rule-${name}`); if (log.length) console.log('   E:', log.splice(0).join(' || ')); return o; };
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 25000 });
  await b(page, /Classes$/).last().click();
  for (const [day, time] of [['Fri', '10am'], ['Thu', '6pm'], ['Wed', '9am'], ['Wed', '11pm']]) {
    await b(page, new RegExp(`^${day} `)).first().click(); await b(page, /Add a class/).first().click(); await page.getByTestId('v6-b_schedule').waitFor();
    if (!(await b(page, day).getAttribute('aria-pressed') ?? await b(page, day).getAttribute('aria-selected'))) console.log('day preset?', await b(page, day).evaluate(e => e.outerHTML.slice(0, 200)));
    await page.getByLabel('Time').fill(time); await page.getByLabel('Class name').fill(`${day} club`); await dump(page, `rule-j-form-${day}`); await b(page, /Add this class/).click(); for (let i = 0; i < 4; i++) { await page.waitForTimeout(600); console.log('   toast?', (await page.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(-140)); }
    await step(`j-added-${day}-${time}`, async () => {});
    if (day === 'Sat') { await step('sat-tap', () => b(page, /Sat club, /).first().click()); await step('sat-tap2', () => b(page, /Sat club, /).first().click()); await b(page, /Sat club, /).first().click(); await step('thu', () => b(page, /^Thu /).first().click()); await step('sat-again', () => b(page, /^Sat /).first().click()); }
  }
});
