import { chromium } from '@playwright/test';
import fs from 'node:fs';
export const BASE = process.env.BASE || 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const OUT = new URL('../', import.meta.url).pathname;
export const SHOTS = OUT + 'screenshots/';
export const log = { console: [], network: [], timings: [] };
export async function launch(size = { width: 390, height: 844 }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: size });
  const page = await context.newPage();
  page.on('console', m => { if (m.type() === 'error') log.console.push({ url: page.url(), text: m.text().slice(0, 300) }); });
  page.on('pageerror', e => log.console.push({ url: page.url(), text: 'pageerror ' + String(e).slice(0, 300) }));
  page.on('response', r => { if (r.status() >= 400) log.network.push({ status: r.status(), method: r.request().method(), url: r.url().replace(/\?.*/, '').slice(0, 200) }); });
  page.on('requestfailed', r => log.network.push({ status: 'failed', method: r.method(), url: r.url().replace(/\?.*/, '').slice(0, 200), err: r.failure()?.errorText }));
  return { browser, context, page };
}
export async function shot(page, name) { await page.screenshot({ path: SHOTS + name + '.png' }); return 'testing/2026-12-06/Q18-B/screenshots/' + name + '.png'; }
export async function text(page) { return (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 3000); }
export function save(name, obj) { fs.writeFileSync(OUT + name, JSON.stringify(obj, null, 2)); }
export const PW = process.env.Q20_TEST_PASSWORD; if (!PW) throw new Error('set Q20_TEST_PASSWORD (fictional dev accounts)');
export async function signin(page, email) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PW);
  const t = Date.now();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  try { await page.getByRole('tab', { name: /Today/ }).waitFor({ timeout: 25000 }); }
  catch (e) { await page.screenshot({ path: SHOTS + 'Q20-EXP-signin-failure-' + Date.now() + '.png' }); console.log('SIGNIN FAIL: ' + (await text(page)).slice(0, 600)); throw e; }
  log.timings.push({ step: 'signin', ms: Date.now() - t });
  await page.waitForTimeout(1500);
}
export function stepper(page, R, prefix) {
  return async function step(name, fn, shotName) {
    const t = Date.now();
    try { await fn(); await page.waitForTimeout(2200); R[name] = { ok: true, ms: Date.now() - t, text: await text(page) }; }
    catch (e) { R[name] = { ok: false, ms: Date.now() - t, err: String(e).split('\n')[0].slice(0, 200), text: await text(page).catch(() => '') }; }
    if (shotName) R[name].shot = await shot(page, shotName);
    console.log('## ' + name + (R[name].ok ? '' : ' ERR ' + R[name].err));
    return R[name].ok;
  };
}
export const btn = (page, n) => page.getByRole('button', { name: n, exact: true }).first();
export async function controls(page) {
  return { inputs: await page.locator('input,textarea,select').evaluateAll(es => es.filter(e => e.offsetParent !== null).map(e => e.getAttribute('aria-label') || e.placeholder)), buttons: (await page.getByRole('button').allInnerTexts()).map(s => s.replace(/\n/g, ' ')) };
}
