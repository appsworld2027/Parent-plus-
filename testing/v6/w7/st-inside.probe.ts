// Lane Q267: V6-R-33 inside the app, on the real local services: each screen opened for the first time while nothing answers, while the server answers 500, and with no connection.
import { test } from '@playwright/test';
import { WAYS, API, coach, say, seen, settled, shot, tap } from './st-kit';
test.use({ timezoneId: 'Asia/Kolkata' });
const J = { status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"Fictional outage"}' };
const names = (process.env.ST_ONLY ?? Object.keys(WAYS).join()).split(',');
for (const mode of (process.env.ST_MODES ?? 'hang,500,offline').split(',')) for (let part = 0; part < 3; part++) test(`${mode} ${part}`, async ({ page }) => { test.setTimeout(560_000); await coach(page, mode + part); let cut = false;
  await page.route(API, r => r.request().method() === 'OPTIONS' || !cut ? r.fallback() : mode === '500' ? r.fulfill(J) : mode === 'offline' ? r.abort('internetdisconnected') : undefined as any);
  for (const n of names.filter((_n: string, i: number) => i % 3 === part)) { cut = false; await page.context().setOffline(false);
    try {
      await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await settled(page); await page.waitForTimeout(500); const steps = WAYS[n];
      for (const x of steps.slice(0, -1)) { await tap(page, x); await settled(page); }
      await page.waitForTimeout(300); cut = true; if (mode === 'offline') { await page.context().setOffline(true); await page.waitForTimeout(200); }
      await tap(page, steps.at(-1)!); await page.waitForTimeout(mode === 'hang' ? 900 : 200); if (mode !== 'hang') await settled(page); await page.waitForTimeout(400);
      const s = await seen(page); await shot(page, `${mode}-${n}`); say(mode, n, s);
      if (mode !== 'hang' && s.err) { cut = false; await page.context().setOffline(false); await page.waitForTimeout(300); const b = page.getByRole('button', { name: 'Try again', exact: true }); if (await b.count()) await b.first().click(); await settled(page); await page.waitForTimeout(500); const e = await seen(page); say('  then', n, 'err', e.err, 'off', e.off, e.words.slice(0, 160)); }
    } catch (e) { say(mode, n, 'NOT REACHED', String(e).split('\n')[0].slice(0, 140), String(e).match(/waiting for .*/)?.[0].slice(0, 100) ?? '', (await seen(page)).words.slice(0, 500)); }
  } });
