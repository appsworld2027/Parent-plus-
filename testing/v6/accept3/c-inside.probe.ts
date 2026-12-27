// P303 tester C, V6-R-33: the screens inside the app, each with its request hanging, refused (500) and offline. C_MODE and C_PART choose a minute's worth.
import { test } from '@playwright/test';
import { check, into, phone, sql } from './kit';
import { existsSync, readFileSync } from 'node:fs';
import { INSIDE, network, note, seedStates, type Full, type Net } from './c-states';
import { OUT } from './kit';
const mode = (process.env.C_MODE ?? '500') as Net, [part, of] = (process.env.C_PART ?? '1/3').split('/').map(Number);
test(`${mode} ${part}/${of}`, async ({ browser }) => {
  const s: Full = existsSync(`${OUT}/cst.json`) ? JSON.parse(readFileSync(`${OUT}/cst.json`, 'utf8')) : seedStates('cst'), mine = INSIDE.filter((_, i) => i % of === part - 1), open: Record<string, { p: Awaited<ReturnType<typeof phone>>; n: Awaited<ReturnType<typeof network>> }> = {};
  sql(`update class_sessions set starts_at=now()-interval '5 min', ends_at=now()+interval '50 min' where academy_id=(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${s.l.email}') and starts_at<now()+interval '1 hour' and ends_at>now()-interval '3 hours'`);
  for (const [n, name, who, steps] of mine) try {
    if (!open[who]) { const p = await phone(browser); const nn = await network(p.context()); await into(p, s[who].email); open[who] = { p, n: nn }; }
    const { p, n: net } = open[who]; await net.set('ok');
    if (name === 'today') { if (mode === 'offline') { await net.set('offline'); await p.waitForTimeout(1500); } else { await net.set(mode); await p.reload(); await p.waitForTimeout(mode === 'hang' ? 6000 : 4000); } const r = await note(p, n, name, mode); check(`R33 ${mode} ${name}`, r.words.length > 25 && r.controls > 0, [r.shows, r.words]); await net.set('ok'); continue; }
    await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(900);
    for (const step of steps.slice(0, -1)) { await step(p); await p.waitForTimeout(500); }
    net.zero(); await net.set(mode); await steps[steps.length - 1](p); await p.waitForTimeout(mode === 'hang' ? 1500 : 1800); const r = await note(p, n, name, mode);
    check(`R33 ${mode} ${name}`, r.controls > 0 && (r.words.length > 25 || r.shows === 'loading') && !(mode !== 'ok' && r.shows.includes('empty')), [`asked ${net.asked()}`, r.reached, r.shows, r.words]);
  } catch (e) { check(`R33 ${mode} ${name} REACHED`, false, String(e).slice(0, 300)); }
});
