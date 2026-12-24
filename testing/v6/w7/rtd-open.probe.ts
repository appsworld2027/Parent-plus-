import { test, type Page, type Browser } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { PASS, b, signIn, sql } from './real';
import { API, OUT, coach, mail, now, say, step } from './rtd-kit';
const o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
/** Pictures from the first paint on, about one every 100 ms or faster, plus what every frame of the page held. */
async function film(p: Page, name: string, go: () => Promise<unknown>, until: () => Promise<unknown>) {
  const dir = `${OUT}film/${name}/`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const cdp = await p.context().newCDPSession(p); let last = 0, n = 0; const t0 = Date.now();
  cdp.on('Page.screencastFrame', f => { void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => undefined); const t = Date.now() - t0; if (t - last >= 80 || !n) { last = t; writeFileSync(`${dir}${String(n++).padStart(3, '0')}-${t}.jpg`, Buffer.from(f.data, 'base64')); } });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, everyNthFrame: 1 }); await go(); await until(); await p.waitForTimeout(700); await cdp.send('Page.stopScreencast'); await cdp.detach();
  const f = await p.evaluate(() => (window as any).__frames as string[]); say(name, `${n} pictures, ${Date.now() - t0} ms`, f?.length > 14 ? [...f.slice(0, 9), '...', ...f.slice(-3)] : f);
}
const watchFrames = (p: Page) => p.addInitScript(() => { const w = window as any; w.__frames = []; const t0 = performance.now(); const look = () => { const r = document.getElementById('root'); if (r) { const ids = [...r.querySelectorAll('#opening,[data-testid^=v6-]')].map(e => e.id || e.getAttribute('data-testid')).filter(x => !/topbar|bottombar|body|slide|toast/.test(x!)).slice(0, 2).join(','), ring = [...r.querySelectorAll('[role=progressbar]')].filter(e => e.getAttribute('data-testid') !== 'v6-loading').length, old = /Coach space|Parent space|Opening your classes/.test(r.innerText), hi = /Hi\s+(\S+)/.exec(r.innerText)?.[1] ?? ''; const s = `${ids || 'NO-V6'}${ring ? ' RING' : ''}${old ? ' EARLIER' : ''} ${hi}`; if (w.__frames.length === 0 || w.__frames.at(-1).replace(/^\d+:/, '') !== s) w.__frames.push(`${Math.round(performance.now() - t0)}:${s}`); } requestAnimationFrame(look); }; look(); });
const fresh = async (br: Browser) => { const p = await (await br.newContext(o)).newPage(); await watchFrames(p); return p; };
const lag = (p: Page, ms: number) => p.route(API, async r => { await new Promise(x => setTimeout(x, ms)); await r.fallback().catch(() => undefined); });
test('opening films', async ({ browser }) => {
  test.setTimeout(300_000); const p = await fresh(browser); const today = (q: Page, t = 40_000) => () => q.locator('[data-testid=v6-today] >> text=Quick note').first().waitFor({ timeout: t });
  await film(p, 'first-visit', () => p.goto('/'), () => p.getByTestId('v6-welcome').waitFor()); const c = await coach(p, 'open');
  await film(p, 'signed-in', () => p.goto('/'), today(p));
  await lag(p, 3000); await film(p, 'slow-3s', () => p.goto('/', { waitUntil: 'commit' }), today(p, 60_000)); await p.unrouteAll({ behavior: 'ignoreErrors' });
  // the app's own code late: what the page itself draws
  await p.route(/\.(js|ttf)(\?|$)/, async r => { await new Promise(x => setTimeout(x, 2500)); await r.continue().catch(() => undefined); }); await film(p, 'slow-code', () => p.goto('/', { waitUntil: 'commit' }), today(p)); await p.unrouteAll({ behavior: 'ignoreErrors' });
  // offline for the services, page file reachable
  await p.route(API, r => r.abort('internetdisconnected')); await film(p, 'offline', () => p.goto('/', { waitUntil: 'commit' }), () => p.waitForTimeout(14_000)); say('offline ends', await now(p, 300)); await p.screenshot({ path: `${OUT}open-offline.png` }); await p.unrouteAll({ behavior: 'ignoreErrors' });
  await step('retry', async () => { await b(p, /Try again|Retry/).first().click(); await today(p)(); say('retried', await now(p)); });
  // expired sign-in: the kept access has ended and the service refuses the renewal
  const keys = await p.evaluate(() => Object.keys(sessionStorage).concat(Object.keys(localStorage)).join(',')); say('kept keys', keys.slice(0, 300));
  sql(`delete from auth.sessions where user_id=(select id from auth.users where email='${c.email}')`);
  await p.evaluate(() => { for (const s of [sessionStorage, localStorage]) for (const k of Object.keys(s)) { try { const v = JSON.parse(s.getItem(k)!); if (v?.expires_at) { v.expires_at = 1000; s.setItem(k, JSON.stringify(v)); } } catch { /* not JSON */ } } });
  await film(p, 'expired', () => p.goto('/', { waitUntil: 'commit' }), () => p.waitForTimeout(6000)); say('expired ends', await now(p, 260)); await p.screenshot({ path: `${OUT}open-expired.png` });
  await step('sign in again', async () => { if (await b(p, 'I already have an account').count()) await signIn(p, c.email); else { await p.getByLabel('Email', { exact: true }).fill(c.email); await p.getByLabel('Password', { exact: true }).fill(PASS); await b(p, 'Sign in').click(); } await today(p)(); });
  // sign-out, then somebody else on the same phone
  await b(p, 'Menu').first().click(); await b(p, /Settings/).first().click(); await b(p, 'Sign out').click(); await p.waitForTimeout(900); say('signed out', await now(p, 120)); await film(p, 'signed-out', () => p.goto('/', { waitUntil: 'commit' }), () => p.getByTestId('v6-welcome').waitFor());
  const d = await coach(p, 'other', 'Bela Das'); await lag(p, 600); await film(p, 'other-coach', () => p.goto('/', { waitUntil: 'commit' }), today(p)); await p.unrouteAll({ behavior: 'ignoreErrors' }); void d; void mail;
  for (const [n, u] of [['public-wrong', '/c/no-such-page'], ['parent', '/parent'], ['parent-signup', '/parent/signup'], ['invite-coach', '/?coach_invite=' + 'c'.repeat(64)], ['invite-assistant', '/?assistant_invite=' + 'b'.repeat(64)]] as const) { const q = await fresh(browser); await film(q, n, () => q.goto(u, { waitUntil: 'commit' }), () => q.waitForTimeout(2200)); say(n, await now(q, 160)); await q.context().close(); }
});
