// P303 tester C, V6-R-33: opened while offline, screens still loading after two seconds must end in words (real time, no page clock).
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { check, into, OUT, phone } from './kit';
import { INSIDE, network, note, type Full } from './c-states';
test('offline, some seconds later', async ({ browser }) => {
  const s: Full = JSON.parse(readFileSync(`${OUT}/cst.json`, 'utf8')), p = await phone(browser), net = await network(p.context()); await into(p, s.o.email);
  for (const [n, name, , steps] of INSIDE) if (['student', 'inbox', 'growth', 'sim', 'opps', 'fees'].includes(name)) { await net.set('ok'); await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(700); for (const x of steps.slice(0, -1)) { await x(p); await p.waitForTimeout(400); } await net.set('offline'); const t = Date.now(); await steps[steps.length - 1](p); await p.waitForFunction(() => !document.querySelector('[data-testid=v6-loading]'), null, { timeout: 15000 }).catch(() => undefined); const ms = Date.now() - t; const r = await note(p, n, name, 'offline-later'); check(`R33 offline ${name} ends`, !r.shows.includes('loading') && !r.shows.includes('empty') && ms < 12000, [ms, r.shows, r.words]); }
});
