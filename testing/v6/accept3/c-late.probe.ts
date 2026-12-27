// P303 tester C, V6-R-33: no endless wait. Every request hangs for good; two minutes later (page clock) each screen must say so and offer a way on. Then the line is good again and "Try again" must bring the screen.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, check, into, OUT, phone, sql } from './kit';
import { INSIDE, look, network, note, type Full } from './c-states';
const [part, of] = (process.env.C_PART ?? '1/3').split('/').map(Number);
test(`late ${part}/${of}`, async ({ browser }) => {
  const s: Full = JSON.parse(readFileSync(`${OUT}/cst.json`, 'utf8')), mine = INSIDE.filter((_, i) => i % of === part - 1), open: Record<string, { p: Awaited<ReturnType<typeof phone>>; n: Awaited<ReturnType<typeof network>> }> = {};
  sql(`update class_sessions set starts_at=now()-interval '5 min', ends_at=now()+interval '50 min' where academy_id=(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${s.l.email}') and starts_at<now()+interval '1 hour' and ends_at>now()-interval '3 hours'`);
  for (const [n, name, who, steps] of mine) try {
    if (!open[who]) { const p = await phone(browser); await p.clock.install(); const nn = await network(p.context()); await into(p, s[who].email); open[who] = { p, n: nn }; }
    const { p, n: net } = open[who]; await net.set('ok'); await p.clock.setSystemTime(new Date()); if (name !== 'today') { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(700); for (const step of steps.slice(0, -1)) { await step(p); await p.waitForTimeout(400); } }
    await net.set('hang'); if (name === 'today') await p.reload(); else await steps[steps.length - 1](p); await p.waitForTimeout(700); const early = (await look(p)).shows; for (let i = 0; i < 6; i++) { await p.clock.runFor(20000); await p.waitForTimeout(60); } await p.waitForTimeout(400);
    const r = await note(p, n, name, 'late'); check(`R33 late ${name}: no endless wait`, !r.shows.includes('loading') && r.words.length > 25 && !r.shows.includes('empty'), [early, r.shows, r.words]);
    await net.set('ok'); const again = b(p, 'Try again').or(b(p, 'Retry')).first(); if (await again.count()) { await again.click(); await p.waitForTimeout(2500); const l = await look(p); check(`R33 late ${name}: comes back`, l.shows === 'content' && l.words.length > 60, [l.shows, l.words]); }
  } catch (e) { check(`R33 late ${name} REACHED`, false, String(e).slice(0, 300)); }
});
