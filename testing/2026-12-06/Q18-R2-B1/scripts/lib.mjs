import { chromium } from '@playwright/test';
import fs from 'node:fs';
export const BASE = 'https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app';
export const OUT = new URL('../', import.meta.url).pathname;
export const SHOTS = OUT + 'screenshots/';
export const STATE = '/tmp/claude-0/s/934626150196/scratchpad/q40state/';
export const REL = 'testing/2026-12-06/Q18-R2-B1/screenshots/';
export const log = { console: [], network: [], timings: [] };
export async function launch(size = { width: 390, height: 844 }, role) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const opts = { viewport: size };
  if (role && fs.existsSync(STATE + role + '.json')) opts.storageState = STATE + role + '.json';
  const context = await browser.newContext(opts);
  const page = await context.newPage();
  page.on('console', m => { if (m.type() === 'error') log.console.push({ url: page.url(), text: m.text().slice(0, 300) }); });
  page.on('pageerror', e => log.console.push({ url: page.url(), text: 'pageerror ' + String(e).slice(0, 300) }));
  page.on('response', r => { if (r.status() >= 400) log.network.push({ status: r.status(), method: r.request().method(), url: r.url().replace(/\?.*/, '').slice(0, 200) }); });
  page.on('requestfailed', r => log.network.push({ status: 'failed', method: r.method(), url: r.url().replace(/\?.*/, '').slice(0, 200), err: r.failure()?.errorText }));
  return { browser, context, page };
}
export async function saveState(context, role) { await context.storageState({ path: STATE + role + '.json' }); }
export async function shot(page, name, full = false) { await page.screenshot({ path: SHOTS + name + '.png', fullPage: full }); return REL + name + '.png'; }
export async function text(page) { return (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 4000); }
export function save(name, obj) { fs.writeFileSync(OUT + 'logs/' + name, JSON.stringify(obj, null, 2)); }
export async function open(page) {
  const t = Date.now();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('tab', { name: /Today/ }).waitFor({ timeout: 30000 });
  log.timings.push({ step: 'open', ms: Date.now() - t });
  await page.waitForTimeout(1500);
}
export async function tab(page, n) { await page.getByRole('tab', { name: new RegExp(n) }).first().click(); await page.waitForTimeout(2500); }
export const btn = (page, n) => page.getByRole('button', { name: n, exact: true }).first();
export async function controls(page) {
  return { inputs: await page.locator('input,textarea,select').evaluateAll(es => es.filter(e => e.offsetParent !== null).map(e => e.getAttribute('aria-label') || e.placeholder)), buttons: (await page.getByRole('button').allInnerTexts()).map(s => s.replace(/\n/g, ' ')) };
}
