import { open, BASE, shot, texts, controls, signIn } from './lib.mjs';
const { browser, page, log } = await open();
page.on('response', async r => { if (r.url().includes('/rpc/') && /trial|visitor|enrol|waitlist|seat/.test(r.url())) console.log('RESP', r.url().split('rpc/')[1], r.status(), (await r.text()).slice(0, 220)); });
await signIn(page, 'qa-q24-1206a-coach@example.test');
await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'Trials', exact: true }).click(); await page.waitForTimeout(7000);
const t = await texts(page); const i = t.indexOf('Trials |'); console.log('TRIALS', t.slice(i, i + 1800)); console.log(await controls(page)); await shot(page, 'Q24-TR', '01-trials-inbox');
console.log(JSON.stringify(log)); await browser.close();
