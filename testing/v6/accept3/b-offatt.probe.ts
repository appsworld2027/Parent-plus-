// P303-B: a class is running, the phone is offline: does the register open, how long does it wait, what does it say?
import { test } from '@playwright/test';
import { b, check, enter, make, phone, shot, sql, words } from './b-kit';
type S = Record<string, { email: string; id: string; ac: string }> & { s1: string };
for (const [tag, opened, end] of [['a', true, false], ['b', true, true], ['c', false, false]] as const) test(`register ${tag}`, async ({ browser }) => {
  const s = make<S>(`b-of${tag}`, `o=coach('b-of${tag}','Lata Iyer',('football',)); b=batch(o,'Early group'); s1=one(o,b,'-10 min'); [kid(o,n,[b]) for n in ('Asha Test','Vir Test')]; sql(f"update enrolments set starts_on='2026-12-01' where academy_id='{o.ac}'"); out(OUT,o=o,s1=s1)`), p = await phone(browser); await enter(p, s.o.email);
  if (opened) { await b(p, /Mark attendance/).click(); await p.getByText('Asha Test').first().waitFor(); await b(p, 'Back').click(); await p.waitForTimeout(900); }
  await p.context().setOffline(true); if (end) { await b(p, /End class/).click(); await p.waitForTimeout(1500); } const t0 = Date.now(); await b(p, /Mark attendance/).click(); const seen: string[] = []; let last = '';
  while (Date.now() - t0 < 24000) { const w = (await words(p)).replace(/^coachplus.*?☰ \| /, '').slice(0, 130); if (w !== last) { seen.push(`${Math.round((Date.now() - t0) / 100) / 10}s ${w}`); last = w; } await p.waitForTimeout(400); } await shot(p, `offatt-${tag}`); check(`OFF register ${tag}`, /Asha Test|couldn.t load/.test(last), seen);
});
