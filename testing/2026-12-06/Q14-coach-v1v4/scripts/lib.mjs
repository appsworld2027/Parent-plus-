// Q14 helper: real preview + real parentplus-dev, headless Chrome. Fictional data only.
import { chromium } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BASE = 'https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app';
export const RUN = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SHOTS = join(RUN, 'screenshots');
mkdirSync(SHOTS, { recursive: true });
const LOG = join(RUN, 'raw-log.jsonl');

export function log(obj) { appendFileSync(LOG, JSON.stringify({ t: new Date().toISOString(), ...obj }) + '\n'); }

export async function open(vp = { width: 390, height: 844 }, opts = {}) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const context = await browser.newContext({ viewport: vp, permissions: ['microphone'], ...opts });
  const page = await context.newPage();
  const diag = { console: [], failed: [], http4xx: [] };
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') diag.console.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', e => diag.console.push('pageerror: ' + e.message.slice(0, 300)));
  page.on('requestfailed', r => diag.failed.push(`${r.method()} ${r.url().slice(0, 160)} ${r.failure()?.errorText}`));
  page.on('response', r => { if (r.status() >= 400) diag.http4xx.push(`${r.status()} ${r.request().method()} ${r.url().replace(/\?.*/, '').slice(0, 160)}`); });
  return { browser, context, page, diag };
}

export async function shot(page, id, step, focus) {
  if (focus) { try { await (typeof focus === 'string' ? page.getByText(focus).first() : focus).scrollIntoViewIfNeeded({ timeout: 3000 }); } catch {} }
  const p = join(SHOTS, `${id}--${step}.png`);
  await page.screenshot({ path: p, fullPage: true });
  return `testing/2026-12-06/Q14-coach-v1v4/screenshots/${id}--${step}.png`;
}

export async function texts(page) {
  return page.evaluate(() => document.body.innerText.slice(0, +(process.env.TXTMAX || 4000)));
}

export async function controls(page) {
  return page.evaluate(() => [...document.querySelectorAll('button,a,input,textarea,select,[role=tab],[role=button],[role=checkbox],[role=switch],[role=radio]')]
    .filter(e => e.offsetParent !== null)
    .map(e => `${e.tagName.toLowerCase()}${e.getAttribute('role') ? '[' + e.getAttribute('role') + ']' : ''}:${(e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || e.getAttribute('name') || '').trim().slice(0, 50)}`));
}
