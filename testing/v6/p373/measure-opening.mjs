// QA-DEF first opening (P373): how long a coach waits, measured on a production web export by a robot, not on a phone.
//   node testing/v6/p373/measure-opening.mjs <export> [runs=5] [slow,4g] [--detail]
// Conditions: Chromium 390 x 812, processor slowed 4 times, a new browser context for every run (nothing cached), files compressed as on the live site.
//   slow = 400 kbps with 400 ms delay; 4g = 9 Mbps with 165 ms. The database is answered here, each answer after the same delay, with invented data.
// Open means: "signin" the e-mail field of the sign-in can be used (one tap on "I already have an account" included); "today" Home stands with the coach's own classes and its next class with its children, and nothing on it loads, for a coach who is still signed in; "whole" the lesson of that class stands there too.
// Three runs at a time on a machine with four cores. The number that counts is the median.
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { LINES, serve } from '../../../scripts/measure-first-load.mjs';

const CPU = 4, SIDE_BY_SIDE = 3, KIDS = ['Aarav', 'Diya', 'Kabir', 'Mira', 'Rohan'], DAY = 86_400_000;
const at = (days, hour) => { const d = new Date(Date.now() + days * DAY); d.setUTCHours(hour, 0, 0, 0); return d.toISOString(); };
const USER = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'coach@example.test', email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), session = () => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, exp, iat: exp - 3600, session_id: 's', amr: [{ method: 'password', timestamp: exp - 3600 }] })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'invented', user: USER }; };
const TABLES = { academies: [{ id: 'academy-test', name: 'Example Academy', timezone: 'Asia/Kolkata', currency: 'INR' }], batches: [{ id: 'b1', name: 'Beginners', archived_at: null }],
  class_sessions: [-7, -5, 2, 4, 9].map((d, i) => ({ id: `s${i}`, batch_id: 'b1', starts_at: at(d, 10), ends_at: at(d, 11), status: 'scheduled', room: '', attendance_revision: d < 0 ? 1 : 0 })),
  students: KIDS.map((name, i) => ({ id: `k${i}`, name, age_years: 7, archived_at: null })), enrolments: KIDS.map((_, i) => ({ id: `e${i}`, batch_id: 'b1', student_id: `k${i}`, starts_on: '2026-01-01', ends_on: null })),
  batch_teaching_paths: [{ batch_id: 'b1', created_at: at(-10, 9), version: 1, stages: [] }], coach_persona: [{ prefs: {} }], coach_profile: [{ gender: 'F', expertise: ['drawing'] }], profiles: [{ display_name: 'Ananya' }], coach_look: [{ size_id: 'size:M' }] };
const RPCS = { coach_home_ready: true, coach_onboarding_get: null };
const HEAD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
const backend = (context, latency, asked, slowed = {}) => context.route(u => u.hostname.endsWith('.supabase.co'), async r => {
  const q = r.request(), path = new URL(q.url()).pathname, name = path.split('/').pop(); if (q.method() !== 'OPTIONS') asked.push(name); await new Promise(d => setTimeout(d, slowed[name] ?? latency));
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: HEAD }).catch(() => {});
  let json = []; if (path.includes('/token')) json = session(); else if (path.endsWith('/user')) json = USER; else if (path.includes('/rpc/')) json = name in RPCS ? RPCS[name] : []; else if (path.includes('/rest/')) { const rows = TABLES[name] ?? []; json = String(q.headers().accept).includes('vnd.pgrst.object') ? rows[0] ?? null : rows; }
  await r.fulfill({ json, headers: { ...HEAD, ...(Array.isArray(json) && { 'content-range': json.length ? `0-${json.length - 1}/${json.length}` : '*/0' }) } }).catch(() => {});
});
const email = p => p.locator('input[autocomplete="email"]').first(), account = p => p.getByRole('button', { name: 'I already have an account', exact: true });
const HOME = '[data-testid=v6-today]', drawn = p => p.waitForFunction(h => { const e = document.querySelector(h); return !!e && e.checkVisibility({ visibilityProperty: true }) && !document.querySelector('[data-testid=v6-loading]') && /5 students/.test(e.textContent ?? ''); }, HOME, { polling: 50 });
const whole = p => p.waitForFunction(h => { const e = document.querySelector(h); return !!e?.checkVisibility({ visibilityProperty: true }) && /Theme:/.test(e.textContent ?? ''); }, HOME, { polling: 50 }); // the lesson of the next class too
async function signedIn(browser, url) { // once, on a quick line: what the browser of a coach who is signed in holds
  const context = await browser.newContext({ viewport: { width: 390, height: 812 } }), page = await context.newPage(); await backend(context, 0, []); await page.goto(url); await account(page).click(); await email(page).fill(USER.email); await page.getByLabel('Password', { exact: true }).fill('invented-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await drawn(page); const kept = await page.evaluate(() => [{ ...localStorage }, { ...sessionStorage }]); await context.close(); return kept;
}
async function once(browser, url, who, line, kept, slowed) {
  const context = await browser.newContext({ viewport: { width: 390, height: 812 } }); context.setDefaultTimeout(110_000); const page = await context.newPage(), cdp = await context.newCDPSession(page), asked = [], files = new Map(), names = new Map(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await backend(context, LINES[line].latency, asked, slowed); if (who === 'today') await context.addInitScript(([l, s]) => { for (const [k, v] of Object.entries(l)) localStorage.setItem(k, v); for (const [k, v] of Object.entries(s)) sessionStorage.setItem(k, v); }, kept);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, ...LINES[line] }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const t0 = new Map(); cdp.on('Network.requestWillBeSent', e => t0.set(e.requestId, e.timestamp)); cdp.on('Network.responseReceived', e => names.set(e.requestId, new URL(e.response.url).pathname.split('/').pop() || 'page')); let start; cdp.on('Network.loadingFinished', e => { if (names.has(e.requestId)) { start ??= t0.get(e.requestId); files.set(`${names.get(e.requestId)}`, [t0.get(e.requestId) - start, e.timestamp - start, e.encodedDataLength]); } });
  try {
    await page.goto(url, { waitUntil: 'commit' }); if (who === 'signin') { await account(page).click(); await email(page).waitFor(); } else await drawn(page);
    const ms = await page.evaluate(() => performance.now()); let all = ms; if (who === 'today') { await whole(page); all = await page.evaluate(() => performance.now()); }
    return { ms, all, kb: Math.round([...files.values()].reduce((n, f) => n + f[2], 0) / 1000), files: [...files], asked: [...asked], errors };
  } finally { await context.close(); }
}
const median = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)], s = ms => +(ms / 1000).toFixed(1);
const [dir, runs = '5', lines = 'slow,4g'] = process.argv.slice(2).filter(a => !a.startsWith('--')), detail = process.argv.includes('--detail'), slowArg = process.argv.find(a => a.startsWith('--slow=')), slowed = slowArg ? { [slowArg.slice(7)]: 9000 } : {}, only = process.argv.find(a => a.startsWith('--only='))?.slice(7);
const site = await serve(resolve(dir)), browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {});
try {
  const kept = await signedIn(browser, site.url), jobs = lines.split(',').flatMap(line => ['signin', 'today'].filter(w => !only || w === only).flatMap(who => Array.from({ length: +runs }, () => ({ line, who })))), got = [];
  await Promise.all(Array.from({ length: SIDE_BY_SIDE }, async () => { for (let j; (j = jobs.shift());) got.push({ ...j, ...await once(browser, site.url, j.who, j.line, kept, slowed) }); }));
  for (const line of lines.split(',')) for (const who of ['signin', 'today']) { const l = got.filter(g => g.line === line && g.who === who); if (!l.length) continue; console.log(JSON.stringify({ who, line, median: s(median(l.map(x => x.ms))), runs: l.map(x => s(x.ms)), whole: s(median(l.map(x => x.all))), kb: l[0].kb, errors: l.flatMap(x => x.errors) }));
    if (detail) { console.log('  asked: ' + l[0].asked.join(' ')); for (const [n, [a, b, z]] of l[0].files) console.log(`  ${a.toFixed(1).padStart(5)} to ${b.toFixed(1).padStart(5)} s ${String(Math.round(z / 1000)).padStart(4)} KB ${n}`); } }
} finally { await browser.close(); site.close(); }
