import { open, BASE, shot, texts, controls, signIn, rpcLog } from './lib.mjs';

const RUN = process.env.RUN; const st = `/home/claude/qa-q24/testing/2026-12-06/Q18-B2/logs/state-${RUN}.json`;
const { browser, ctx, page, log } = await open(); rpcLog(page, log);
await signIn(page, 'qa-q24-'+RUN+'-coach@example.test'); console.log('AFTER SIGNIN', await texts(page));
await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.waitForTimeout(1200);
console.log('EMPTY:', await texts(page)); await shot(page, 'Q24-ONB', '01-empty');
await page.getByRole('textbox', { name: 'Your name' }).fill('  Meera Test  ');
await page.getByRole('textbox', { name: 'Academy name' }).fill('A'.repeat(130));
await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.waitForTimeout(1500);
console.log('LONG:', await texts(page)); await shot(page, 'Q24-ONB', '02-long-name');
if (await page.getByRole('button', { name: 'Create my workspace' }).count()) {
  await page.getByRole('textbox', { name: 'Academy name' }).fill('Q24 Fictional Clay Room');
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Create my workspace' }).dblclick(); await page.waitForTimeout(9000);
  console.log('CREATE ms', Date.now() - t0);
}
console.log(await texts(page)); console.log(await controls(page)); await shot(page, 'Q24-ONB', '03-after-create');
await ctx.storageState({ path: st }); console.log(JSON.stringify(log)); await browser.close();
