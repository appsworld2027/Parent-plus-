import { test } from '@playwright/test';
import { PASS, b, onboard, signIn, sql } from './real';
import { cutter, kept, mail, marks, openAtt, say, shared, shot, signOut, tab, twoClasses, words } from './rta-kit';
const hist = (a: string) => sql(`select count(*) from attendance where academy_id='${a}'`)[0];
test('A reopened tab, sign-in per tab, Retry', async ({ page }) => {
  const net = await cutter(page), { a } = await twoClasses(page, 'ret'); await openAtt(page, 'Advanced'); await net(true); for (const x of await b(page, 'Absent').all()) await x.click(); await b(page, 'Done').click(); await page.waitForTimeout(600);
  page.on('dialog', d => void d.accept()); await page.reload(); await page.waitForTimeout(9000); say('off', await words(page, 200), marks(a)); await net(false); await page.waitForTimeout(3000); say('on, no tap', marks(a), await words(page, 120)); if (await b(page, 'Retry').count()) await b(page, 'Retry').click(); await page.waitForTimeout(4000); await shot(page, '13303-ret'); say('retry', marks(a), await words(page), await kept(page));
});
test('B closed tab, sign-in shared', async ({ page, context }) => {
  await shared(page); const net = await cutter(page), { a } = await twoClasses(page, 'shr'); await openAtt(page, 'Advanced'); await net(true); for (const x of await b(page, 'Present').all()) await x.click(); await b(page, 'Done').click(); await page.waitForTimeout(600); say('banner', await words(page, 200)); await shot(page, '13304-shared-off');
  await page.close(); const p = await context.newPage(); await p.goto('/'); await p.waitForTimeout(9000); say('reopened off', await words(p, 200), await kept(p), marks(a)); await net(false); await p.waitForTimeout(1500); if (await b(p, 'Retry').count()) await b(p, 'Retry').click(); await p.waitForTimeout(4000); say('on', marks(a), await words(p), await kept(p)); await shot(p, '13303-shared-on');
});
test('C the same class marked meanwhile in a second browser', async ({ page, browser }) => {
  const net = await cutter(page), { a, email } = await twoClasses(page, 'sec'); await openAtt(page, 'Advanced'); await net(true); await b(page, 'Present').first().click(); await b(page, 'Present').last().click(); await b(page, 'Done').click(); await page.waitForTimeout(600);
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 812 } }), q = await ctx.newPage(); await signIn(q, email); await q.getByTestId('v6-today').waitFor(); await openAtt(q, 'Advanced'); await b(q, 'Present').first().click(); await b(q, 'Absent').last().click(); await b(q, 'Done').click(); await q.waitForTimeout(1500); say('second browser', marks(a));
  await net(false); await page.waitForTimeout(3500); say('first online', marks(a), await words(page, 500)); await shot(page, '13303-conflict'); await b(page, 'Open attendance').click(); await page.waitForTimeout(1800); say('opened', await words(page, 500)); await shot(page, '13303-conflict2');
  await b(page, 'Done').click(); await page.waitForTimeout(600); say('done', await words(page, 500)); if (await page.getByLabel(/Why/).count()) { await page.getByLabel(/Why/).fill('Zoya came late'); await b(page, 'Save the change').click(); await page.waitForTimeout(1500); } say('end', marks(a), await words(page, 300), await kept(page)); await page.reload(); await page.waitForTimeout(2500); say('reload', marks(a), await kept(page)); await ctx.close();
});
test('D sign out with unsent marks, then another coach', async ({ page }) => {
  const net = await cutter(page), { a, email } = await twoClasses(page, 'out'); const other = mail('oth');
  await openAtt(page, 'Advanced'); await net(true); for (const x of await b(page, 'Present').all()) await x.click(); await b(page, 'Done').click(); await page.waitForTimeout(600); await tab(page, 'Classes'); await signOut(page); say('asked', (await words(page, 900)).slice(-500)); await shot(page, '13303-signout');
  const r = b(page, /Remove.*sign out/i); if (await r.count()) await r.click(); await page.waitForTimeout(3000); say('out', await words(page, 150), await kept(page)); await net(false); await page.waitForTimeout(500);
  await onboard(page, { email: other, name: 'Bela Sen', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners' }); await page.waitForTimeout(6000); say('other', await words(page, 300), marks(a), await kept(page), email);
});
test('E session ended without a question, another coach, first coach again', async ({ page }) => {
  await shared(page); const net = await cutter(page), { a, email } = await twoClasses(page, 'ses'), other = mail('ot2'); await openAtt(page, 'Advanced'); await net(true); for (const x of await b(page, 'Present').all()) await x.click(); await b(page, 'Done').click(); await page.waitForTimeout(600);
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (/auth-token|supabase|sb-/.test(k)) localStorage.removeItem(k); }); await net(false); await page.reload(); await page.waitForTimeout(3000); say('nobody signed in', await words(page, 120), await kept(page), marks(a));
  await onboard(page, { email: other, name: 'Bela Sen', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners' }); await page.waitForTimeout(6000); say('other coach', await words(page, 300), 'first marks', marks(a), await kept(page)); await shot(page, '13303-other'); await tab(page, 'Classes'); await signOut(page); say('other out', (await words(page, 700)).slice(-250)); const r = b(page, /Remove.*sign out/i); if (await r.count()) await r.click(); await page.waitForTimeout(2500); say('kept', await kept(page));
  await signIn(page, email); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(4000); say('first again', marks(a), hist(a), await words(page, 200), await kept(page)); void PASS;
});
