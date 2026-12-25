// W7 round 8, lane RTI: on the real services: timer with reduced motion, fees of one child in two classes, order of names, long and Hindi names at 320 and 390, titles on the deeper pages, sign out and the browser's history.
import { writeFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, signIn, sql } from './real';
import { at, flat, go, heard, listen, say, OUT } from './rti-kit';
import { layout } from './a11y-kit';
const email = process.env.RTI!, a = () => sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0];
const names = (p: any, id: string) => p.getByTestId(id).first().evaluate((e: Element) => [...e.querySelectorAll('button,[role=button]')].map(x => x.getAttribute('aria-label') ?? x.textContent));
test('timer with reduced motion', async ({ page }) => {
  sql(`update class_sessions set starts_at=now()+interval '3 hours 5 min', ends_at=now()+interval '4 hours 5 min' where id=(select id from class_sessions where academy_id='${a()}' and starts_at>now()-interval '3 hours' and status='scheduled' order by starts_at limit 1)`);
  for (const reducedMotion of ['reduce', 'no-preference'] as const) { await page.emulateMedia({ reducedMotion }); if (reducedMotion === 'reduce') await signIn(page, email); else await page.reload(); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1500); const read = async () => (await page.evaluate(() => document.body.innerText.match(/in \d+ .*/)?.[0]))?.trim(); const x = await read(); await page.waitForTimeout(3200); const y = await read(); await page.screenshot({ path: `${OUT}timer-${reducedMotion}.png` }); say('item', { timer: reducedMotion, x, y, name: await page.getByRole('button', { name: /next class/i }).first().getAttribute('aria-label').catch(() => null) }); }
});
test('names: fees, order, long, Hindi', async ({ page }) => {
  test.setTimeout(200_000); const id = a();
  if (!sql(`select 1 from students where academy_id='${id}' and name like 'Venkata%'`).length) sql(`insert into batches(id,academy_id,name,monthly_fee_paise) values(gen_random_uuid(),'${id}','शुरुआती चित्रकला एवं रंग मिश्रण कक्षा',150000); update batches set monthly_fee_paise=200000 where academy_id='${id}' and name='Beginners';
    insert into students(academy_id,name,created_at) select '${id}',x,now()+n*interval '1 s' from unnest(array['Zed One','Zed Two','Zed Three','Venkatanarasimharajuvaripeta Lakshmi Satyanarayana 235','आराध्या श्रीवास्तव चतुर्वेदी बालसुब्रमण्यम']) with ordinality t(x,n);
    insert into enrolments(academy_id,student_id,batch_id,starts_on) select '${id}',s.id,bb.id,current_date-20 from students s, batches bb where s.academy_id='${id}' and bb.academy_id='${id}' and not exists(select 1 from enrolments e where e.student_id=s.id and e.batch_id=bb.id) and (bb.name='Beginners' or s.name='Aarav');`);
  await signIn(page, email); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1000);
  for (const w of [390, 320]) { await page.setViewportSize({ width: w, height: 812 });
    for (const [tab, tid] of [['📅', 'v6-classes'], ['👥', 'v6-students'], ['💬', 'v6-feedback'], ['🏠', 'v6-today']]) { await b(page, new RegExp(`^(${tab} ?)?${{ '📅': 'Classes', '👥': 'Students', '💬': 'Feedback', '🏠': 'Today' }[tab]}$`)).last().click(); await page.getByTestId(tid).waitFor(); await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}long-${tid}-${w}.png` });
      const wide = await page.evaluate(() => [...document.querySelectorAll('[data-testid=v6-body],html')].map(e => e.scrollWidth - e.clientWidth)); say('item', { w, tid, wide, bad: await layout(page), names: w === 390 && /students|feedback/.test(tid) ? (await names(page, tid)).slice(0, 18) : undefined }, 1200); }
    await b(page, 'Menu').click(); await b(page, /Fees/).first().click(); await page.waitForTimeout(1800); await page.screenshot({ path: `${OUT}long-fees-${w}.png` }); say('item', { fees: (await names(page, 'v6-fees')).slice(0, 20), bad: await layout(page) }, 1200); await b(page, 'Back').click(); await page.waitForTimeout(400); }
});
test('deeper pages and sign out', async ({ page, context }) => {
  test.setTimeout(200_000); await listen(page); await signIn(page, email); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1000); const NAMES = /Aarav|Mira|Kabir|Zed|Venkat|आराध्या|Beginners|शुरुआती|Ananya|Rao/;
  const see = async (name: string, f: () => Promise<any>) => { let bad = ''; try { await f(); } catch (e) { bad = String(e).split('\n')[0].slice(0, 200); } await page.waitForTimeout(1300); await page.screenshot({ path: `${OUT}deep-${name.replace(/\W+/g, '-')}.png` }); const h1 = await page.locator('h1,[role=heading][aria-level="1"]').allTextContents(); say('item', { deep: name, bad: bad || undefined, title: await page.title(), url: page.url().split('18092')[1], focus: flat(await at(page)), h1 }); };
  const kid = async () => { await b(page, /Students$/).last().click(); await page.getByText('Aarav', { exact: true }).first().click(); await page.getByTestId('v6-student').first().waitFor(); };
  for (const x of [/^Correct the name/, /^Pause, move/, /^Families connected/, /^Share feedback for/]) await see(`child ${x.source.slice(1, 14)}`, async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await kid(); await b(page, x).first().click(); });
  await see('fees records', async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await b(page, 'Menu').click(); await b(page, /Fees/).first().click(); await page.waitForTimeout(1200); await page.getByText(/Parents pay you directly/).click(); });
  await see('fee confirm', async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await b(page, 'Menu').click(); await b(page, /Fees/).first().click(); await b(page, /^Confirm Kabir/).first().click(); });
  await see('fee open', async () => { await b(page, /^Open Kabir/).first().click(); });
  await see('plan', async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await b(page, /Classes$/).last().click(); await b(page, /^Open Beginners/).first().click(); await b(page, /^Plan/).first().click(); });
  await see('your page', async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await b(page, 'Menu').click(); await b(page, /Your page/).first().click(); });
  await see('settings', async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await b(page, 'Menu').click(); await b(page, /Settings/).first().click(); });
  await see('sign out', async () => { await go(page, /Sign out/); }); await see('sign out yes', async () => { if (await page.getByRole('dialog').count()) await go(page, /Sign out|Yes/, { wait: 2500 }); });
  const cdp = await context.newCDPSession(page), nav = await cdp.send('Page.getNavigationHistory'), all = await heard(page), titles = [...new Set(all.filter(x => x[1] === 'title').map(x => x[2]))], adr = [...new Set(all.filter(x => x[1] === 'address').map(x => x[2]))];
  const list = [...new Set(nav.entries.map((e: any) => `${e.title} | ${e.url}`))]; say('item', { history: list, titles, adr, withName: [...titles, ...adr, ...list].filter(x => NAMES.test(x)) }, 3000); writeFileSync(`${OUT}history.txt`, JSON.stringify({ history: list, titles, addresses: adr }, null, 1));
  await see('back after sign out', async () => { await page.goBack(); }); const store = await page.evaluate(() => JSON.stringify({ ...localStorage })); say('item', { leftOnPhone: store.length, names: store.match(new RegExp(NAMES.source, 'g'))?.slice(0, 5) ?? [], keys: await page.evaluate(() => Object.keys(localStorage)) });
});
