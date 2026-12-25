// W7 lane PRIV (a),(b): the signed-in parent beside the coach, on the real services. Uses the pair made by priv-parent and priv-connect.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, classNow, dump, PASS, SHOTS, signIn, sql, watch } from './real';
const S = JSON.parse(readFileSync(SHOTS + 'priv-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const parentSees = async (p: Page, x: string) => { await b(p, 'Refresh family records').click(); await p.waitForTimeout(1800); return `${x}: ${(await p.locator('body').innerText()).includes(x)}`; };
test('feedback and broadcast beside a real parent', async ({ browser }) => {
  test.setTimeout(240_000); console.log('class', classNow(S.coach, 10));
  const px = await (await browser.newContext(o)).newPage(); await px.goto('/parent'); await px.getByLabel('Email address').first().fill(S.parent); await px.locator('input[type=password]').first().fill(PASS); await b(px, 'Sign in').click(); await b(px, 'Refresh family records').waitFor();
  const c = await (await browser.newContext(o)).newPage(), log = watch(c); await signIn(c, S.coach); await c.getByTestId('v6-today').waitFor();
  const home = async () => { for (let i = 0; i < 3 && await b(c, 'Back to Today').count(); i++) { await b(c, 'Back to Today').click(); await c.waitForTimeout(600); } if (await b(c, 'Back').count()) { await b(c, 'Back').click(); await c.waitForTimeout(400); } };
  const toFeedback = async () => { await home(); await b(c, /Feedback$/).last().click(); await b(c, /Type$/).click(); };
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', n, String(e).slice(0, 400)); await dump(c, 'priv-err-' + n, 100); } };
  await step('private', async () => {
    await toFeedback(); await b(c, 'Mira S').click(); await c.getByLabel('Write feedback').fill('mira mixed   nine greens in class'); console.log('typed', await parentSees(px, 'nine greens'));
    await b(c, 'Preview message').click(); await dump(c, 'priv-f1-review', 800); console.log('previewed', await parentSees(px, 'nine greens'));
    await b(c, 'Edit').click(); await c.getByLabel('Write feedback').fill('Mira mixed five blues.'); await b(c, 'Preview message').click(); await dump(c, 'priv-f2-review', 600); console.log('edited, not approved', await parentSees(px, 'five blues'));
    await b(c, 'Approve and send').dblclick(); await dump(c, 'priv-f3-sent', 1500); console.log('approved', await parentSees(px, 'five blues'), await parentSees(px, 'nine greens'), 'copies', await px.getByText('Mira mixed five blues.').count()); await px.screenshot({ path: SHOTS + 'priv-f4-parent.png' });
  });
  for (const [i, t] of ['Om Patil led us today', 'om led us today', 'Mira was a star', 'आरव ने अच्छा किया', 'We practised zoë and lines', 'They felt real joy today', 'Well done Kabu today'].entries()) await step('group' + i, async () => {
    await toFeedback(); await b(c, 'Whole group').click(); await c.getByLabel('Write feedback').fill(t); await b(c, 'Preview message').click(); await b(c, 'Approve and send').click(); await c.waitForTimeout(1200);
    const w = await c.locator('body').innerText(); console.log('GROUP', JSON.stringify(t), '->', /cannot name a child/.test(w) ? 'refused' : await c.locator('[data-testid^=v6-]').first().getAttribute('data-testid'), await parentSees(px, t)); if (i < 2) await c.screenshot({ path: `${SHOTS}priv-g${i}.png` }); });
  const sheet = async () => { await home(); await b(c, /Classes$/).last().click(); await c.waitForTimeout(600); await c.getByRole('button', { name: /Beginners/ }).first().click(); await b(c, /Send broadcast message/).click(); };
  await step('bsheet', async () => { await sheet(); for (const t of ['Om Patil was brilliant', 'Om was brilliant today, well done Om', 'Mira was brilliant', 'आरव आज सबसे आगे था', 'Zoe was brilliant', 'Bring joy and colours', 'Kabir’s painting is up']) {
      await c.getByLabel('Your message').fill(t); await c.waitForTimeout(150); console.log('BROADCAST', JSON.stringify(t), (await b(c, 'Approve and send').isDisabled()) ? 'refused: ' + ((await c.locator('body').innerText()).match(/This goes to every family.*/)?.[0]) : 'ALLOWED'); }
    await c.getByLabel('Your message').fill('Om was brilliant today, well done Om'); await c.waitForTimeout(200); await c.screenshot({ path: SHOTS + 'priv-b1-om.png' }); console.log('before approval', await parentSees(px, 'Om was brilliant'));
    await b(c, 'Approve and send').dblclick(); await dump(c, 'priv-b2', 1500); console.log('after', await parentSees(px, 'Om was brilliant'), 'copies', await px.getByText('Om was brilliant today', { exact: false }).count()); await px.screenshot({ path: SHOTS + 'priv-b3-parent.png', fullPage: true }); });
  console.log('E', log.join('|')); console.log(sql(`select body from batch_announcements x join academies a on a.id=x.academy_id join auth.users u on u.id=a.owner_id where u.email='${S.coach}'`));
});
