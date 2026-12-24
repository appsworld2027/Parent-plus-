// Lane RTR round 12 (from rta-off): offline work arrives once and is never called saved too early. Real services.
import { test } from '@playwright/test';
import { b, sql } from './real';
import { at, kept, marks, openAtt, say, shot, tab, twoClasses, words } from './rtr-akit';
test('one class offline', async ({ page, context }) => {
  const { a } = await twoClasses(page, 'one');
  await openAtt(page, 'Advanced'); await context.setOffline(true); for (const x of await b(page, 'Present').all()) await x.click(); await b(page, 'Done').click(); await page.waitForTimeout(700); await shot(page, '13303-1off'); say('off', await words(page), await kept(page), marks(a));
  await tab(page, 'Today'); await page.waitForTimeout(600); await shot(page, '13303-1today'); say('today off', await words(page));
  await context.setOffline(false); await page.waitForTimeout(3000); await shot(page, '13303-1on'); say('on', marks(a), await words(page), await kept(page));
  await page.reload(); await page.waitForTimeout(2500); say('reload', marks(a), await words(page));
});
test('two classes offline', async ({ page, context }) => {
  const { a } = await twoClasses(page, 'two');
  await tab(page, 'Classes'); await page.waitForTimeout(500); await context.setOffline(true);
  for (const n of ['Beginners', 'Advanced']) { await tab(page, 'Classes'); await page.waitForTimeout(500); say(n, await words(page, 250)); await b(page, new RegExp(`^Open ${n}`)).first().click(); await page.waitForTimeout(400); await page.getByText('Attendance', { exact: true }).click(); const t0=Date.now(); await b(page, 'Present').first().waitFor({ timeout: 20000 }).catch(() => undefined); say('att after ms', Date.now() - t0, await words(page, 250)); await b(page, 'Present').first().click(); await b(page, 'Absent').last().click(); await b(page, 'Done').click(); await page.waitForTimeout(500); say('after done', await words(page, 300)); await shot(page, `13303-2${n}`); }
  say('kept', await kept(page), marks(a)); await context.setOffline(false); await page.waitForTimeout(3500); say('on', marks(a), await words(page), sql(`select count(*),max(version) from (select 1 as version from attendance where academy_id='${a}') q`)); await shot(page, '13303-2on');
});

test('reopen offline', async ({ page, context }) => {
  // the app opened again while the phone still has no connection: the page file loads, every service call fails.
  const { a } = await twoClasses(page, 'reo');
  await openAtt(page, 'Advanced'); await context.setOffline(true); for (const x of await b(page, 'Absent').all()) await x.click(); await b(page, 'Done').click(); await page.waitForTimeout(600);
  let cut = true; await context.route(/\/(rest|auth|functions|storage)\/v1\//, r => cut ? r.abort('internetdisconnected') : r.fallback());
  await context.setOffline(false); await page.addInitScript(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => !(window as any).__off || (window as any).__off === 'no' }); (window as any).__off = 'yes'; });
  const asked: string[] = []; page.on('dialog', d => { asked.push(d.type()); void d.accept(); });
  await page.reload(); await page.waitForTimeout(6000); say('open offline', asked, await words(page), await kept(page), marks(a)); await shot(page, '13303-reopen-off');
  await page.waitForTimeout(6000); say('12s', await words(page));
  cut = false; await page.evaluate(() => { (window as any).__off = 'no'; window.dispatchEvent(new Event('online')); }); await page.waitForTimeout(5000); say('online', marks(a), await words(page), await kept(page)); await shot(page, '13303-reopen-on');
  await page.reload(); await page.waitForTimeout(3000); say('reload', marks(a), await words(page), await kept(page));
});
test('closed tab', async ({ page, context }) => {
  const { a, email } = await twoClasses(page, 'cls');
  await openAtt(page, 'Advanced'); await context.setOffline(true); for (const x of await b(page, 'Present').all()) await x.click(); await b(page, 'Done').click(); await page.waitForTimeout(600);
  const asked: string[] = []; page.on('dialog', d => { asked.push(d.type()); void d.accept(); });
  await page.close({ runBeforeUnload: true }); await new Promise(r => setTimeout(r, 1500)); await context.setOffline(false);
  const p = await context.newPage(); await p.goto('/'); await p.waitForTimeout(3000); say('closed', asked, await words(p, 200), await kept(p), marks(a), email);
});
