// Render the v4 prototype locally (file://) to compare screens.
import { open, shot, texts, controls } from './lib.mjs';
import { resolve } from 'node:path';
const P = 'file://' + resolve(process.cwd(), '../../../../docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html');
const { browser, page } = await open({ width: 1280, height: 900 });
await page.goto(P); await page.waitForTimeout(1500);
const clicks = (process.env.CLICKS || '').split('|').filter(Boolean);
for (const c of clicks) { await page.getByText(c, { exact: true }).first().click(); await page.waitForTimeout(600); }
await shot(page, 'PROTO-' + (process.env.TAG || 'start'), '01');
console.log(await texts(page)); console.log((await controls(page)).slice(0, 120).join('\n'));
await browser.close();
