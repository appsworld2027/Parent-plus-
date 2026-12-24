// Q302: Approve and send on the plain local address, one tap and two quick taps; every request and its time.
import { test } from '@playwright/test';
import { D, WHO, b, log, route, settled, visit, walk, words } from './q302-kit';
for (const [w, taps] of [[WHO[0], 1], [WHO[1], 2]] as const) test(`send ${w.id} ${taps}`, async ({ browser }) => {
  const p = await visit(browser, w.id), t0 = Date.now(); const seen: string[] = [];
  await walk(p, 'feedback'); await b(p, w.kids[3]).click(); await b(p, 'Steady').click(); await b(p, 'Preview message').click(); await settled(p);
  p.on('requestfinished', async r => { const x = await r.response(); seen.push(`${Date.now() - t0} ${r.method()} ${r.url().split('/v1/')[1]?.slice(0, 90)} ${x?.status()}`); }); p.on('requestfailed', r => seen.push(`${Date.now() - t0} FAILED ${r.url().split('/v1/')[1]?.slice(0, 90)} ${r.failure()?.errorText}`)); p.on('console', m => { if (m.type() === 'error') seen.push('CONSOLE ' + m.text().slice(0, 200)); });
  if (taps === 1) await b(p, 'Approve and send').click(); else await b(p, 'Approve and send').dblclick(); const s = Date.now(); while (await route(p) === 'v6-review' && Date.now() - s < 30000 && !/Could not/.test(await words(p))) await p.waitForTimeout(200);
  await p.waitForTimeout(1500); log('send', `${w.id} ${taps}: ${Date.now() - s} ms ${await route(p)} ${(await words(p)).slice(0, 420)}\n   ${seen.join('\n   ')}`); await p.screenshot({ path: `${D}send-${w.id}.png` });
});
