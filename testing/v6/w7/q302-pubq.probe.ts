// Q302: the published screens and the page a parent opens, beside the prototype; then ask, and send an enquiry with two quick taps.
import { test, type Page } from '@playwright/test';
import { D, WHO, b, cut, lines, log, mail, phone, proto, route, secure, settled, sql, walk, words } from './q302-kit';
void phone;
for (const w of WHO) test(`published ${w.id}`, async ({ browser }) => {
  const pair = async (p: Page, r: string, n: string, state = '') => { await p.mouse.move(0, 0); await p.waitForTimeout(300); await p.screenshot({ path: `${D}p-${n}-${w.id}-app.png` }); const v = await proto(browser, w, r, state); await v.locator('#p1').screenshot({ path: `${D}p-${n}-${w.id}-v6.png` });
    const A = (await words(p)).split(' | '), V = (await lines(v, '#p1')).filter(x => !['9:41', '▂▄▆ ᯤ ▮'].includes(x)); await v.close(); log('pubq', `## ${w.id} ${n} [${await route(p)}]\n  only V6: ${V.filter(x => !A.includes(x)).join(' ¦ ')}\n  only app: ${A.filter(x => !V.includes(x)).join(' ¦ ')}\n  cut: ${(await cut(p)).join(' ¦ ')}`); };
  const p = await secure(browser, w);
  for (const r of ['page', 'card', 'qr', 'brochure']) { await walk(p, r); await pair(p, r, r, 'S.f.pub=true'); }
  const url = sql(`select token from coach_pages where user_id=(select id from auth.users where email='${mail(w)}')`)[0];
  const g = await secure(browser, null); await g.goto(`/c/${url}`); await g.getByText('Ask a question').waitFor({ timeout: 15000 }); await g.waitForTimeout(1500); await pair(g, 'par_open', 'par_open');
  await b(g, 'Ask a question').click(); await g.waitForTimeout(700); await pair(g, 'par_faq', 'par_faq'); await g.goBack(); await g.waitForTimeout(600); log('pubq', `${w.id} Back from Ask: ${(await words(g)).slice(0, 80)}`);
  await b(g, 'Enquire now').first().click(); await g.waitForTimeout(700); await pair(g, 'par_enq', 'par_enq');
});
