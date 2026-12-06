import { open, BASE, shot, texts, signIn, rpcLog } from './lib.mjs';
const { browser, page, log } = await open();
page.on('response', async r => { if (r.url().includes('save_coach_page')) console.log('RESP', r.status(), (await r.text()).slice(0, 300), 'REQ', r.request().postData()?.slice(0, 300)); });
await signIn(page, 'qa-q24-1206a-coach@example.test');
await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'My Class Page', exact: true }).click();
await page.getByRole('button', { name: 'Save draft' }).waitFor({ timeout: 30000 });
const f = async (o) => { for (const [k, v] of Object.entries(o)) await page.getByLabel(k, { exact: true }).fill(v); };
const good = { 'Activity': 'Clay modelling', 'About your classes': 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.', 'Age group': '4 to 7', 'Area or city': 'Baner, Pune', 'Price note': 'Fictional 1500 per month' };
for (const [tag, extra] of [['15-area-street', { 'Area or city': '12 MG Road, Baner, Pune' }], ['16-clean', {}], ['17-601', { 'About your classes': 'b'.repeat(601) }], ['18-clean-again', {}]]) {
  await f({ ...good, ...extra }); console.log(tag, 'about len in field', (await page.getByLabel('About your classes', { exact: true }).inputValue()).length);
  await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForTimeout(3000);
  const t = await texts(page); const i = t.indexOf('Activity |'); console.log(tag, t.slice(i, i + 600)); await shot(page, 'Q24-CP', 'pending-' + tag);
}
await browser.close();
