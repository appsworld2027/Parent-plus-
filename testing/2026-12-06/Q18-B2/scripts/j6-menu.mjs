import { open, BASE, shot, texts, controls, signIn, rpcLog } from './lib.mjs';
const RUN = process.env.RUN;
const { browser, ctx, page, log } = await open(); rpcLog(page, log);
await signIn(page, 'qa-q24-'+RUN+'-coach@example.test');
await page.getByText('☰').first().click(); await page.waitForTimeout(1500);
console.log(await texts(page)); console.log(await controls(page)); await shot(page, 'Q24-MENU', '01-open');
const target = process.env.ITEM;
if (target) { await page.getByText(target, { exact: true }).first().click(); await page.waitForTimeout(5000);
  console.log('ITEM:', await texts(page)); console.log(await controls(page)); await shot(page, 'Q24-MENU', '02-' + target.replace(/\W+/g, '-')); }
console.log(JSON.stringify(log)); await browser.close();
