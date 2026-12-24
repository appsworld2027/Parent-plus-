// P303-B: V6-R-37, ages: is an idea for younger children shown to an older class without a word (the orchestrator's suspicion, QA-DEF-14460)?
import { test } from '@playwright/test';
import { again, b, check, enter, make, phone, shot, sql, words } from './b-kit';
type P = { email: string; id: string; ac: string };
for (const [sub, old, young] of [['phonetics', 10, 5], ['hindi', 14, 6], ['drawing', 12, 6]] as const) test(`ages ${sub}`, async ({ browser }) => {
  const s = make<Record<string, P>>(`b-ag-${sub}`, `o=coach('b-ag-${sub}','Tara Sen',('${sub}',)); b=batch(o,'Evening group'); weekly(o,b,[1,3,4,5],'10:00'); [kid(o,n,[b],age=${old}) for n in ('Asha Test','Vir Test')]; out(OUT,o=o)`), p = await phone(browser); await enter(p, s.o.email);
  for (const age of [old, young]) { sql(`update students set age_years=${age} where academy_id='${s.o.ac}'`); await again(p); const got: Record<string, string> = {};
    for (const [n, open] of [['plan', /Next class/i], ['try', /Try this\s*today/], ['ideas', /^Ideas|Ideas/]] as const) { await b(p, open).last().click(); await p.waitForTimeout(1600); got[n] = (await words(p)).slice(0, 620); await shot(p, `ages-${sub}-${age}-${n}`); await b(p, 'Back').click(); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(400); }
    check(`AGES ${sub} ${age}`, true, got.plan); check(`AGES ${sub} ${age} try`, !(/no lesson for these ages/.test(got.plan) && !/ages/i.test(got.try)), got.try); check(`AGES ${sub} ${age} ideas`, !(/no lesson for these ages/.test(got.plan) && !/ages/i.test(got.ideas)), got.ideas); }
});
