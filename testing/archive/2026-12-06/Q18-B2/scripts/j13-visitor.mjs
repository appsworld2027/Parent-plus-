import { open, BASE, shot, texts, controls } from './lib.mjs';
const TOK = process.env.TOK; const VP = process.env.VP === 'desk' ? { width: 1280, height: 800 } : { width: 390, height: 844 }; const T = process.env.VP || 'mob';
const { browser, page, log } = await open(VP);
page.on('response', async r => { if (r.url().includes('/rpc/') && r.request().method() === 'POST' && !/get_shared/.test(r.url())) console.log('RESP', r.url().split('rpc/')[1], r.status(), (await r.text()).slice(0, 200), r.request().postData()?.slice(0, 200)); });
const t0 = Date.now(); await page.goto(BASE + '/c/' + TOK); await page.waitForTimeout(6000); console.log('load', Date.now() - t0);
console.log('PAGE', await texts(page)); console.log(await controls(page)); await shot(page, 'Q24-VIS', T + '-01-page');
if (process.env.FORM) {
  const sub = async (tag, vals) => { for (const [k, v] of Object.entries(vals)) await page.getByLabel(k, { exact: false }).first().fill(v); const b = page.getByRole('button', { name: /request|send|ask/i }).first(); if (process.env.DBL && tag.includes('valid')) await b.dblclick(); else await b.click(); await page.waitForTimeout(3500); const t = await texts(page); console.log(tag, '=>', t.slice(Math.max(0, t.length - 900))); await shot(page, 'Q24-VIS', `${T}-${tag}`); };
  const labels = await page.evaluate(() => [...document.querySelectorAll('input,textarea')].map(e => e.getAttribute('aria-label') || e.placeholder));
  console.log('LABELS', labels);
  eval(process.env.FORM);
}
console.log(JSON.stringify(log)); await browser.close();
