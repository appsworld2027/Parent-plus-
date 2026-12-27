import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { PASS, b, signIn } from './real';
import { OUT, PATHS, all, say, settled, shot, step, tab, walk } from './rtg-kit';
const st = JSON.parse(readFileSync(OUT + 'dates.json', 'utf8')); void PASS;
const T = { early: '2026-12-24T00:30:20+05:30', late: '2026-12-23T23:30:20+05:30' } as const, seen: Record<string, Record<string, string>> = {};
const D = /\d|Mon|Tue|Wed|Thu|Fri|Sat|Sun|today|tomorrow|yesterday/i;
const extra: Record<string, (p: Page) => Promise<unknown>> = {
  staff: async p => { await walk(p, 'academy'); await b(p, /^Meera Rao/).first().click(); await p.waitForTimeout(1500); },
  invoice: async p => { await walk(p, 'records'); await b(p, /^Open invoice for Aarav/).first().click(); await p.waitForTimeout(1200); },
  enrolment: async p => { await walk(p, 'student'); await b(p, /Pause, move or leave/).first().click(); await p.waitForTimeout(1200); },
  conversation: async p => { await walk(p, 'student'); await p.waitForTimeout(600); await b(p, /[Mm]essage|conversation|Talk/).first().click(); await p.waitForTimeout(1200); },
};
test.describe.configure({ mode: 'serial' });
for (const [t, iso] of Object.entries(T)) for (const zone of ['Asia/Kolkata', 'America/New_York']) test(`${t} ${zone}`, async ({ browser }) => {
  test.setTimeout(200_000); const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, timezoneId: zone })).newPage(); await p.clock.setFixedTime(new Date(iso)); await signIn(p, st.o); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500);
  const got: Record<string, string> = {}, k = zone.slice(0, 4);
  for (const n of [...Object.keys(PATHS).filter(x => !/kit|card|brochure|reminders/.test(x)), ...Object.keys(extra)]) await step(n, async () => { if (extra[n]) await extra[n](p); else await walk(p, n); await settled(p); await p.waitForTimeout(300); got[n] = await all(p); await shot(p, `d-${t}-${k}-${n}`); });
  if (zone === 'Asia/Kolkata') { seen[t] = got; for (const [n, s] of Object.entries(got)) say(t, n, s.split('|').map(x => x.trim()).filter(x => D.test(x) && !/^(Today)$/.test(x)).join(' | ').slice(0, 420)); }
  else for (const [n, s] of Object.entries(got)) { const A = (seen[t][n] ?? '').split(' | '), B = s.split(' | '); const x = A.filter(y => !B.includes(y)), y = B.filter(z => !A.includes(z)); say(t, n, x.length || y.length ? `DIFFERENT kolkata ${JSON.stringify(x.slice(0, 6))} new york ${JSON.stringify(y.slice(0, 6))}` : 'same'); }
  await p.context().close(); void tab;
});
test('assistant', async ({ browser }) => { for (const zone of ['Asia/Kolkata', 'America/New_York']) { const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, timezoneId: zone })).newPage(); await signIn(p, st.asst); await p.waitForTimeout(4000); say('assistant', zone, (await all(p)).slice(0, 700)); await shot(p, `d-assistant-${zone.slice(0, 4)}`); await p.context().close(); } });
