// Q16 hands-on harness (fictional data only). Secrets/codes stay in /tmp/q16-state.json, never in the repo.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
export const BASE = 'https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app';
export const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const SHOTS = path.join(OUT, 'screenshots');
const STATE = '/tmp/q16-state.json';
export const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
export function save() { fs.writeFileSync(STATE, JSON.stringify(state, null, 2), { mode: 0o600 }); }
if (!state.run) { state.run = 'q16' + Date.now().toString(36).slice(-5); state.pw = process.env.Q16_PW || ('Fictional ' + crypto.randomUUID()); save(); }
export const log = [];
export function note(id, msg) { const line = `${new Date().toISOString()} ${id} ${msg}`; console.log(line); log.push(line); }
export async function launch() { return chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); }
export async function page(browser, vp = { width: 390, height: 844 }) {
  const ctx = await browser.newContext({ viewport: vp });
  const p = await ctx.newPage();
  p._diag = { console: [], failed: [], requests: 0 };
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') p._diag.console.push(`${m.type()}: ${m.text().slice(0, 250)}`); });
  p.on('pageerror', e => p._diag.console.push('pageerror: ' + String(e).slice(0, 250)));
  p.on('request', () => p._diag.requests++);
  p.on('response', r => { if (r.status() >= 400) p._diag.failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(/[?#].*$/, '').replace(/^https:\/\/[^/]+/, '')}`); });
  p.on('requestfailed', r => p._diag.failed.push(`FAILED ${r.method()} ${r.url().replace(/[?#].*$/, '')} ${r.failure()?.errorText}`));
  return p;
}
export async function shot(p, id, step) {
  // Mask invite codes and passwords in evidence.
  await p.evaluate(() => { for (const el of document.querySelectorAll('[aria-label="Parent invitation code"]')) el.textContent = '[redacted QA invitation code]'; for (const el of document.querySelectorAll('input')) if (/^[0-9a-f]{64}$/.test(el.value)) el.style.color = 'transparent'; }).catch(() => {});
  const f = path.join(SHOTS, `${id}--${step}.png`);
  await p.screenshot({ path: f, fullPage: true, animations: 'disabled' });
  return path.relative(path.resolve(OUT, '../../..'), f);
}
export const results = [];
export function result(test_id, tester_status, actual_result, tester_evidence) { results.push({ test_id, tester_status, actual_result, tester_evidence }); note(test_id, `${tester_status}: ${actual_result}`); }
export function flush(name) {
  fs.writeFileSync(path.join(OUT, 'logs', name + '.json'), JSON.stringify({ results, log }, null, 2));
}
export async function timed(fn) { const t = Date.now(); await fn(); return Date.now() - t; }
export async function axe(p) {
  await p.addScriptTag({ path: path.resolve(OUT, '../../../node_modules/axe-core/axe.min.js') });
  const r = await p.evaluate(async () => { const res = await window.axe.run(document, { resultTypes: ['violations'] }); return res.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help })); });
  return r;
}
export async function smallTargets(p) {
  return p.evaluate(() => [...document.querySelectorAll('[role=button],[role=tab],button,a,[role=radio],[role=checkbox],input,select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24); }).map(e => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40) + ` ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
}
export async function overflowX(p) { return p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1); }
