// P303 tester C: what the state table made doubtful, again with fresh data. V6-R-33.
import { test } from '@playwright/test';
import { b, check, into, make, phone, shot, words } from './kit';
import { network } from './c-states';
test('Welcome while offline', async ({ browser }) => {
  const p = await phone(browser), net = await network(p.context()); await p.goto('/'); await p.waitForTimeout(3000); await net.set('offline'); const seen: string[] = [];
  for (let i = 0; i < 9; i++) { await p.waitForTimeout(2000); seen.push(await p.evaluate(() => { const v = [...document.querySelectorAll('img')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 100 && r.left > -50 && r.left < 200; }); return v.map(e => (e.naturalWidth ? 'drawn' : 'EMPTY')).join('+') || 'no picture'; })); if (i % 3 === 1) await shot(p, `r33-welcome-off-${i}`); }
  const t = await words(p); check('R33 Welcome offline: pictures stay', !seen.includes('EMPTY') && !seen.includes('no picture'), seen); check('R33 Welcome offline: says the phone is offline', /offline/i.test(t), t.slice(-300));
  await b(p, /Get started/).click(); await p.waitForTimeout(400); check('R33 control: the next screen says it', /You’re offline/.test(await words(p)), 'account');
});
test('Menu when the server refuses', async ({ browser }) => {
  for (const [n, code] of [['mn1', "o=coach('mn1','Meera'); b=batch(o,'Weekend Art'); weekly(o,b,[6],'10:00'); invited(o,'mn1i','Ravi',b); out(OUT,o=o)"], ['mn2', "o=coach('mn2','Anil',('football',),'M'); b=batch(o,'Squad'); weekly(o,b,[1,2,3,4,5],'10:00'); out(OUT,o=o); prefs(o,declaredCoachType='home_tutor'); print(sql(f\"select prefs from coach_persona where user_id='{o.id}'\"))"]] as const) {
    const s = make(n, code), p = await phone(browser), net = await network(p.context()); await into(p, s.o.email); await b(p, 'Menu').click(); await p.waitForTimeout(1500); const good = (await words(p)).split(' | ')[2]; await p.reload(); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(800); await net.set('500'); await b(p, 'Menu').click(); await p.waitForTimeout(2500); const bad = (await words(p)).split(' | ')[2]; await shot(p, `r33-menu-${n}`); check(`R33 Menu under a server error says no other coach type (${n})`, bad === good || !/coach|owner|tutor/i.test(bad), { good, bad });
  }
});
