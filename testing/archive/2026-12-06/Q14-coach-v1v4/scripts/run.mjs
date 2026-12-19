// Runner: signs in as the fictional coach (EMAIL/PW) in a fresh context, then runs the steps module given as argv[2].
import { open, BASE, shot, texts, controls, log } from './lib.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const EMAIL = process.env.EMAIL, PW = process.env.PW;
const vp = process.env.DESK ? { width: 1280, height: 800 } : { width: 390, height: 844 };
const o = await open(vp);
const { page, browser, diag } = o;
const net = [];
page.on('request', r => { if (/supabase\.co\/(rest|functions|storage)/.test(r.url())) net.push({ m: r.method(), u: r.url().replace(/^.*supabase.co/, '').replace(/\?.*/, ''), t: Date.now() }); });
page.on('response', r => { if (/supabase\.co\/(rest|functions|storage)/.test(r.url())) { const e = net.findLast(n => n.u === r.url().replace(/^.*supabase.co/, '').replace(/\?.*/, '') && !n.s); if (e) { e.s = r.status(); e.ms = Date.now() - e.t; } } });
let signinMs = null;
if (EMAIL) {
  await page.goto(BASE);
  await page.getByRole('textbox', { name: 'Email address' }).fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PW);
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('tab', { name: 'Today' }).first().waitFor({ timeout: 30000 });
  signinMs = Date.now() - t0;
}
const mod = await import(pathToFileURL(resolve(process.argv[2])).href);
const h = { page, shot: (id, s, f) => shot(page, id, s, f), texts: () => texts(page), controls: () => controls(page), net, diag, wait: ms => page.waitForTimeout(ms), BASE };
let err = null;
try { await mod.default(h); } catch (e) { err = String(e).slice(0, 600); console.log('STEP ERROR', err); await shot(page, 'ERR-' + process.argv[2].replace(/\W/g, ''), 'fail').catch(() => {}); }
const bad = net.filter(n => n.s >= 400);
const slow = net.filter(n => n.ms > 1500).map(n => `${n.u} ${n.ms}ms`);
console.log('signinMs', signinMs, 'requests', net.length, 'bad', JSON.stringify(bad), 'slow', slow.slice(0, 10));
console.log('console', JSON.stringify(diag.console.filter(c => !c.includes('"lock" option'))), 'failed', JSON.stringify(diag.failed));
log({ script: process.argv[2], signinMs, nreq: net.length, bad, slow, console: diag.console.filter(c => !c.includes('"lock" option')), failed: diag.failed, err });
await browser.close();
