// W7 lane PRIV (b),(e): publish for real, read as a guest, ask, enquire; then the QR code; then cancel a class named after children.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
// @ts-ignore -- pngjs ships no types; used only to read a picture in this test
import { PNG } from 'pngjs'; import jsQR from 'jsqr';
import { b, dump, PASS, SHOTS, sql, watch } from './real';
import { publishPage, moreWays } from './real';
const S = JSON.parse(readFileSync(SHOTS + 'priv-state.json', 'utf8')), HOST = 'coach.example.test', o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true }, OUT: string[] = [], say = (x: string) => { OUT.push(x); console.log(x.slice(0, 700)); };
test.use({ launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ['--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessRespectPreflightResults,BlockInsecurePrivateNetworkRequests'] } });
const https = (p: Page) => p.route(`https://${HOST}/**`, async r => { const h = { ...r.request().headers() }; delete h.origin; delete h.referer; await r.fulfill({ response: await r.fetch({ url: r.request().url().replace(`https://${HOST}`, 'http://127.0.0.1:18092'), headers: h }) }); });
const RE = /mira|\bom\b|patil|\bjoy\b|fernandes|आरव|zo[eë]|kabir/i;
test('public', async ({ browser }) => {
  test.setTimeout(240_000); const c = await (await browser.newContext(o)).newPage(), log = watch(c); await https(c);
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', n, String(e).slice(0, 300)); await dump(c, 'priv-err-' + n, 50); } };
  await c.goto(`https://${HOST}/`); await b(c, 'I already have an account').click(); await c.getByLabel('Email', { exact: true }).fill(S.coach); await c.getByLabel('Password', { exact: true }).fill(PASS); await b(c, 'Sign in').click(); await c.waitForTimeout(3500);
  await step('publish', async () => { await b(c, /View Your Profile/).first().click(); await c.waitForTimeout(1200);
    if (await b(c, 'Publish my page').count()) { await publishPage(c); await c.waitForTimeout(900); if (await b(c, 'Add these details').count()) { await b(c, 'Add these details').click(); await dump(c, 'priv-h0', 700); await c.getByLabel(/Age/i).first().fill('6 to 12 years'); await c.getByLabel(/Area/i).first().fill('Indiranagar, Bengaluru'); await b(c, 'Save draft').click(); await c.waitForTimeout(1500); await c.goto(`https://${HOST}/`); await c.getByTestId('v6-today').waitFor({ timeout: 8000 }); await b(c, /View Your Profile/).first().click(); await publishPage(c); } }
    await dump(c, 'priv-h1', 2500); });
  const [row] = sql(`select status,coalesce(slug,''),token from coach_pages p join auth.users u on u.id=p.user_id where u.email='${S.coach}'`).map(x => x.split('\t')); say('page ' + row);
  if (row?.[0] === 'shared') {
    const g = await (await browser.newContext(o)).newPage(), glog = watch(g), net: string[] = []; g.on('response', async r => { if (/rest\/v1/.test(r.url()) && r.request().method() === 'POST') net.push(r.url().split('/').pop() + ' <- ' + (r.request().postData() ?? '').slice(0, 200) + ' -> ' + (await r.text().catch(() => '')).slice(0, 1500)); });
    await g.goto('http://127.0.0.1:18092/c/' + (row[1] || row[2])); await dump(g, 'priv-i1-guest', 2500); say(`guest title "${await g.title()}" meta ${JSON.stringify(await g.evaluate(() => [...document.querySelectorAll('meta[name],meta[property]')].map(m => (m.getAttribute('name') ?? m.getAttribute('property')) + '=' + m.getAttribute('content'))))}`); say('child name on the page: ' + RE.exec(await g.locator('body').innerText()) + ' in the head/HTML: ' + RE.exec(await g.evaluate(() => document.documentElement.outerHTML.replace(/<script[\s\S]*?<\/script>/g, '')))); 
    for (const n of net) say('NET ' + n); say('GE ' + glog.join('|'));
    await step('ask', async () => { await b(g, /Ask/).first().click(); await dump(g, 'priv-i2-ask', 700); });
  }
  await step('qr', async () => { await c.goto(`https://${HOST}/`); await c.getByTestId('v6-today').waitFor({ timeout: 8000 }); await b(c, /View Your Profile/).first().click(); await moreWays(c); await dump(c, 'priv-j0', 700); await b(c, /^QR code/).first().click(); await c.waitForTimeout(1200); const p = PNG.sync.read(await c.screenshot({ path: SHOTS + 'priv-j-qr.png' })); say('QR on screen: ' + jsQR(new Uint8ClampedArray(p.data), p.width, p.height)?.data); });
  await step('cancel', async () => { await c.goto(`https://${HOST}/`); await c.getByTestId('v6-today').waitFor({ timeout: 8000 }); await b(c, /Classes$/).last().click(); await c.waitForTimeout(800); await c.getByRole('button', { name: /Mira and Kabir/ }).first().click(); await b(c, /Cancel the class/).click(); await c.getByLabel(/Reason/).fill('Teacher is away'); await c.waitForTimeout(300); await dump(c, 'priv-k-cancel', 200); await b(c, 'Cancel and tell parents').click(); await c.waitForTimeout(1500); const px = await (await browser.newContext(o)).newPage(); await px.goto('http://127.0.0.1:18092/parent'); await px.getByLabel('Email address').first().fill(S.parent); await px.locator('input[type=password]').first().fill(PASS); await b(px, 'Sign in').click(); await b(px, 'Refresh family records').waitFor(); await px.waitForTimeout(2500); say('parent of Mira reads: ' + (await px.locator('body').innerText()).match(/Class update:.*/)?.[0]); const w = px.getByText(/Class update:/).first(); if (await w.count()) { await w.scrollIntoViewIfNeeded(); await px.screenshot({ path: SHOTS + 'priv-k2-parent.png' }); } });
  writeFileSync(SHOTS + '../priv-public.txt', OUT.join('\n'));
});
