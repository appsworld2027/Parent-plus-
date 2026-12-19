import { open, BASE, shot, texts, controls, signIn, rpcLog } from './lib.mjs';
const RUN = process.env.RUN; const items = process.env.ITEMS.split('|');
const { browser, ctx, page, log } = await open(); rpcLog(page, log);
await signIn(page, 'qa-q24-'+RUN+'-coach@example.test');
for (const it of items) {
  try {
    await page.getByRole('button', { name: '☰' }).or(page.getByText('☰')).first().click({ timeout: 8000 }); await page.waitForTimeout(800);
    await page.getByRole('button', { name: it, exact: true }).click({ timeout: 8000 }); await page.waitForTimeout(9000);
    const t = await texts(page); const i = t.indexOf('☰'); console.log('ITEM', it, ':', t.slice(i, i + 1600)); await shot(page, 'Q24-MENU', '03-' + it.replace(/\W+/g, '-'));
  } catch (e) { console.log('ERR', it, e.message.slice(0, 200)); await shot(page, 'Q24-MENU', '03-ERR-' + it.replace(/\W+/g, '-')); }
}
console.log(JSON.stringify(log)); await browser.close();
