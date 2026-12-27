// Lane Q267: V6-R-33: the connection is cut on each of the 54 screens, and comes back (fixtures: some of these need voice, a photo or an exact step).
import { test } from '@playwright/test';
import { SCREENS, prepare, reached } from './a11y-kit';
import { say, seen, shot } from './st-kit';
for (let part = 0; part < 4; part++) test(`line ${part}`, async ({ browser }) => { test.setTimeout(560_000);
  for (const [n, id, open] of SCREENS.filter((_, i) => i % 4 === part)) { const c = await browser.newContext({ viewport: { width: 390, height: 812 }, baseURL: process.env.PLAYWRIGHT_BASE_URL }), p = await c.newPage(); p.setDefaultTimeout(9000);
    try { await prepare(p); await open(p, {}); await reached(p, id); const was = await seen(p), typed = () => p.evaluate(() => [...document.querySelectorAll<HTMLInputElement>('input,textarea')].map(i => i.value).join('¦')), t = await typed();
      await c.setOffline(true); await p.waitForTimeout(900); const off = await seen(p); await shot(p, `line-${String(n).padStart(2, '0')}-${id}`);
      const look = await p.evaluate(() => { const e = document.querySelector('[data-testid=v6-offline]'); if (!e) return null; const r = e.getBoundingClientRect(), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode()?.parentElement, x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); return { top: Math.round(r.y), left: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), ink: w && getComputedStyle(w).color, live: !!e.closest('[aria-live],[role=alert],[role=status]') || !!e.querySelector('[aria-live],[role=alert],[role=status]'), covered: !(h && e.contains(h)) && y > 0 && y < innerHeight }; });
      await c.setOffline(false); await p.waitForTimeout(900); const back = await seen(p); say('line', n, id, { before: was.off, off: off.off, look, back: back.off, typedKept: t === await typed(), routeKept: off.route === was.route && back.route === was.route });
    } catch (e) { say('line', n, id, 'NOT REACHED', String(e).split('\n')[0].slice(0, 160)); } await c.close(); } });
