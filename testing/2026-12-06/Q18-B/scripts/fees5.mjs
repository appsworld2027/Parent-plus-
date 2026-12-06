import { BASE, launch, shot, text, log, signin, save, btn, stepper } from './lib.mjs';
const { browser, page } = await launch();
const rpc = [];
page.on('response', async r => { if (r.url().includes('/rpc/') && !/get_coach|list_message|announcement|reactions|parent_requests|safety_flags/.test(r.url())) rpc.push({ status: r.status(), u: r.url().split('/rpc/')[1], body: (await r.text().catch(() => '')).slice(0, 160) }); });
await signin(page, 'qa-q20-r1-coach@example.test');
const R = {}; const step = stepper(page, R);
const clip = t => (t || '').replace(/^.*?☰ \| /, '');
await page.getByRole('tab', { name: /Fees/ }).click(); await page.waitForTimeout(3000);
await page.getByRole('button', { name: /Aarav Test/ }).first().click(); await page.waitForTimeout(2500);
await step('record open', () => btn(page, 'Record manual payment').click(), 'fee-receipts-Q20--record-form');
console.log(await page.locator('input,textarea').evaluateAll(es => es.map(e => [e.getAttribute('aria-label'), e.value])));
console.log(await page.getByRole('button').allInnerTexts());
const amt = page.getByLabel('Amount received (₹)');
for (const [i, v] of ['0', '-500', '2000', 'abc'].entries()) {
  await step('amount ' + v, async () => { await amt.fill(v); await btn(page, 'Review manual payment').click(); }, `fee-receipts-Q20--amount-invalid-${i}`);
  const k = page.getByRole('button', { name: 'Keep editing' }); if (await k.count()) { await k.first().click(); await page.waitForTimeout(800); }
}
await step('amount 500 review', async () => { await amt.fill('500'); await btn(page, 'Review manual payment').click(); }, 'fee-receipts-Q20--review-500');
console.log(await page.getByRole('button').allInnerTexts());
save('fees5.json', { R, log, rpc });
for (const [k, v] of Object.entries(R)) console.log('>> ' + k + ': ' + (v.err || '') + clip(v.text).slice(0, 1500));
console.log(JSON.stringify(rpc));
await browser.close();
