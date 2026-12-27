// Q302: parent asks (every ready question, own words, unknown, very long, twice), sends an enquiry (nothing filled, offline, two quick taps), and what the coach then sees.
import { test } from '@playwright/test';
import { D, WHO, b, log, mail, route, secure, settled, sql, walk, words } from './q302-kit';
for (const w of WHO) test(`parent ${w.id}`, async ({ browser }) => {
  const L = (x: string) => log('ask', `${w.id} ${x}`), tail = async () => (await words(g)).slice(-420), toast = async () => (await g.getByTestId('v6-toast').allInnerTexts()).join('/');
  const tok = sql(`select token from coach_pages where user_id=(select id from auth.users where email='${mail(w)}')`)[0], g = await secure(browser, null); await g.goto(`/c/${tok}`); await b(g, 'Ask a question').click(); await g.waitForTimeout(500);
  for (const q of ['What are the timings?', 'Where are the classes?', 'What are the fees?', 'What age is it for?', 'Can we try a class?', 'Is it safe?']) await b(g, q).click();
  await b(g, 'What are the timings?').click(); const ask = g.locator('input').last();
  await b(g, 'Ask').click(); L(`empty ask: ${await toast()}`);
  for (const q of ['Is the teacher qualified?', 'Do you give a sibling discount?', 'x'.repeat(400)]) { await ask.fill(q); await b(g, 'Ask').click(); await g.waitForTimeout(250); }
  await g.waitForTimeout(400); L(`ANSWERS ${(await words(g)).slice(0, 2600).replace(/x{50,}/g, 'XX')}`); await g.screenshot({ path: `${D}ask-${w.id}.png`, fullPage: true });
  await g.reload(); await g.waitForTimeout(2500); L(`reload on Ask: ${(await words(g)).slice(0, 100)}`);
  if (await b(g, 'Enquire now').count()) await b(g, 'Enquire now').first().click(); else { await b(g, 'Back').first().click(); await g.waitForTimeout(500); await b(g, 'Enquire now').first().click(); }
  await g.waitForTimeout(500); const send = b(g, 'Send to the coach'); await send.click(); await g.waitForTimeout(500); L(`nothing filled: ${await tail()} T:${await toast()}`); await g.screenshot({ path: `${D}enq-empty-${w.id}.png` });
  await g.getByLabel('Your name', { exact: true }).fill('Priya Test'); await g.getByLabel('Child age', { exact: true }).fill('6'); await g.getByLabel('Message', { exact: true }).fill('Is there a trial class on Saturday?'); await g.getByLabel('Phone number', { exact: true }).fill('123'); await g.getByRole('checkbox').click(); await send.click(); await g.waitForTimeout(500); L(`bad phone: ${await tail()} T:${await toast()}`);
  await g.getByLabel('Phone number', { exact: true }).fill('98765 43210'); await g.context().setOffline(true); await g.route('https://127.0.0.1:54322/**', r => r.abort()); await send.click(); await g.waitForTimeout(1200); L(`offline: ${await tail()} T:${await toast()}`); await g.screenshot({ path: `${D}enq-off-${w.id}.png` });
  await g.context().setOffline(false); await g.unroute('https://127.0.0.1:54322/**'); await g.waitForTimeout(400); await send.dblclick(); await g.waitForTimeout(1500); L(`sent: ${await tail()}`); await g.screenshot({ path: `${D}enq-sent-${w.id}.png` });
  await b(g, 'Back').first().click(); await g.waitForTimeout(500); L(`Back after sent: ${(await words(g)).slice(0, 70)}`);
  const p = await secure(browser, w); await b(p, 'Menu').first().click(); await settled(p); L(`MENU ${(await words(p)).slice(0, 160)}`); await p.screenshot({ path: `${D}menu1-${w.id}.png` });
  await walk(p, 'notif'); L(`NOTIF ${(await words(p)).slice(0, 200)}`); await p.screenshot({ path: `${D}notif1-${w.id}.png` }); await b(p, /enquir/i).first().click(); await settled(p); L(`opens ${await route(p)} ${(await words(p)).slice(0, 260)}`); await p.screenshot({ path: `${D}inbox1-${w.id}.png` });
  await b(p, /^Reply/).first().dblclick(); await p.waitForTimeout(700); L(`REPLY ${await p.locator('textarea').inputValue()} | ${(await words(p)).slice(-500)}`); await p.screenshot({ path: `${D}reply-${w.id}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(500); L(`escape: ${await route(p)}`);
  await b(p, /^Invite/).first().click(); await p.waitForTimeout(700); L(`INVITE ${await p.locator('textarea').inputValue()} | ${(await words(p)).slice(-420)}`); await p.screenshot({ path: `${D}invite-${w.id}.png` });
  const go = b(p, /Copy|Approve/).last(); L(`approve button "${await go.innerText()}"`); await go.click(); await p.waitForTimeout(1500); L(`copied: ${(await p.evaluate(() => navigator.clipboard.readText())).slice(0, 300)} T:${await p.getByTestId('v6-toast').allInnerTexts()} then ${(await words(p)).slice(0, 200)}`);
});
