// Q302: Enquiries: Reply and Invite by one and by two quick taps, what is copied, Remove, Back, reload.
import { test } from '@playwright/test';
import { D, WHO, b, cut, log, route, secure, settled, walk, words } from './q302-kit';
for (const w of WHO) test(`inbox ${w.id}`, async ({ browser }) => {
  const L = (x: string) => log('inbox', `${w.id} ${x}`), p = await secure(browser, w); await walk(p, 'inbox'); await p.screenshot({ path: `${D}inbox1-${w.id}.png` });
  const open = async () => (await p.locator('textarea').count()) > 0;
  for (const [n, delay] of [['Reply', 40], ['Reply', 200], ['Invite', 40], ['Invite', 200]] as const) { await b(p, new RegExp(`^${n}`)).first().dblclick({ delay }); await p.waitForTimeout(900); L(`${n} double ${delay}: sheet open ${await open()}`); if (await open()) { await p.keyboard.press('Escape'); await p.waitForTimeout(600); } }
  await b(p, /^Reply/).first().click(); await p.waitForTimeout(700); L(`REPLY ${await p.locator('textarea').inputValue()} | ${(await words(p)).slice(-430)} CUT ${await cut(p)}`); await p.screenshot({ path: `${D}reply-${w.id}.png` });
  await p.locator('textarea').fill('Yes, Saturday at 10.'); await p.goBack(); await p.waitForTimeout(700); L(`Back with typed words: sheet ${await open()} on ${await route(p)} ${(await words(p)).slice(-200)}`); await p.screenshot({ path: `${D}replyback-${w.id}.png` }); if (await b(p, 'Leave').count()) await b(p, 'Leave').click(); await p.waitForTimeout(500); if (await open()) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
  await walk(p, 'inbox'); await b(p, /^Invite/).first().click(); await p.waitForTimeout(700); L(`INVITE ${await p.locator('textarea').inputValue()} | ${(await words(p)).slice(-330)}`); await p.screenshot({ path: `${D}invite-${w.id}.png` });
  const go = p.getByRole('button', { name: /copy|approve/i }).last(); await go.click(); await p.waitForTimeout(1500); L(`"copied": ${(await p.evaluate(() => navigator.clipboard.readText())).slice(0, 300)} T:${await p.getByTestId('v6-toast').allInnerTexts()} then ${(await words(p)).slice(0, 160)}`);
  if (w.id === 'football') { await walk(p, 'inbox'); await b(p, /^Remove/).first().dblclick(); await p.waitForTimeout(700); L(`REMOVE ${(await words(p)).slice(-260)}`); await p.screenshot({ path: `${D}remove.png` }); if (await b(p, 'Remove').count() > 0) await b(p, 'Remove').last().click(); await p.waitForTimeout(1200); L(`after ${(await words(p)).slice(0, 160)}`); } void settled;
});
