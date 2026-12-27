// Q302: does the rhythm card of Sent come at all on the real services, and when; does Today show it?
import { test } from '@playwright/test';
import { D, WHO, b, log, route, settled, visit, walk, words, home } from './q302-kit';
for (const w of [WHO[1], WHO[2]]) test(`sent rhythm ${w.id}`, async ({ browser }) => {
  const p = await visit(browser, w.id); await home(p); log('sent', `${w.id} today: ${/rhythm/i.test(await words(p))} ${(await words(p)).match(/YOUR TEACHING RHYTHM.{0,90}/i)?.[0]}`);
  await walk(p, 'feedback'); await b(p, 'Steady').click(); await b(p, 'Preview message').click(); await settled(p); await b(p, 'Approve and send').click(); while (await route(p) !== 'v6-sent') await p.waitForTimeout(100); const s = Date.now();
  for (const ms of [500, 1500, 3000, 8000]) { await p.waitForTimeout(ms - (Date.now() - s)); log('sent', `${w.id} ${ms}: ${(await words(p)).slice(0, 330)}`); } await p.screenshot({ path: `${D}sentlate-${w.id}.png` });
});
