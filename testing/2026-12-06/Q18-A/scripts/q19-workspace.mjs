// Q19 write journey: create the fictional academy, then tour Today + tabs (real parentplus-dev).
import { open, BASE, shot, text, signIn, emailFor } from './lib.mjs';
import fs from 'node:fs';
const RUN = process.env.RUN || 'a1';
const { browser, ctx, page, log } = await open({ width: 390, height: 844 });
console.log('signin ms', await signIn(page, emailFor(RUN)));
console.log('START', await text(page));
if (await page.getByLabel('Your name').count()) {
  await shot(page, 'login-academy-isolation-SC-001', '01-workspace-setup');
  await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.waitForTimeout(1500);
  console.log('EMPTY-SETUP', await text(page)); await shot(page, 'login-academy-isolation-SC-001', '02-empty-setup');
  await page.getByLabel('Your name').fill('Meera Q19 Test');
  await page.getByLabel('Academy name').fill(`Q19 Fictional Studio ${RUN}`);
  const t = Date.now();
  await page.getByRole('button', { name: 'Create my workspace' }).click();
  await page.getByRole('tab', { name: 'Today' }).first().waitFor({ timeout: 30000 }).catch(() => {});
  console.log('workspace ms', Date.now() - t);
}
await page.waitForTimeout(3000);
await shot(page, 'coach-v3-nav-today-SC-001', '01-today');
console.log('TODAY', await text(page));
console.log('TABS', await page.getByRole('tab').allInnerTexts());
console.log('BUTTONS', (await page.getByRole('button').allInnerTexts()).map(s => s.replace(/\n/g, ' ')));
await ctx.storageState({ path: `../state-${RUN}.json` });
fs.writeFileSync(`../workspace-${RUN}.log.json`, JSON.stringify(log, null, 1));
await browser.close();
