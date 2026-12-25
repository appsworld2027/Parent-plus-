// Retest lane RTP: QA-DEF-13301, 13302, 13352, 13353, 13357 in the running app, beside a real connected parent. Expected: nothing that names another child is sent; harmless words are.
import { test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { b, onboard, PASS, SHOTS, sql, watch } from './real';
const KIDS = ['Mira S', 'Om Patil', 'S. Anand', 'Jo Dias', 'Zoë Khan', 'Joy Fernandes', 'Kabir', 'Kabir'];
const out: string[] = [], say = (...x: unknown[]) => { const l = x.join(' '); out.push(l); console.log(l); };
const words = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ');
test('names never reach another family', async ({ page: c, browser }) => {
  test.setTimeout(420_000); const id = Date.now().toString(36), coach = `rtp-a${id}@example.test`, parent = `rtp-p${id}@example.test`, log = watch(c);
  await c.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 220)); say('   screen', (await words(c)).slice(0, 500)); await c.screenshot({ path: `${SHOTS}rtp-err-${n}.png` }); } };
  await onboard(c, { email: coach, name: 'Ananya Rao', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 9pm Beginners' });
  await b(c, /^Add Students/).click(); await c.getByLabel('Student names').fill(KIDS.join('\n')); await b(c, 'Add these students').click(); await c.waitForTimeout(2000); say('added:', (await words(c)).slice(0, 400));
  say('children', sql(`select string_agg(s.name, ', ') from students s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${coach}'`));
  writeFileSync(SHOTS + 'rtp-state.json', JSON.stringify({ coach, parent }));
  const px = await (await browser.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true })).newPage();
  await step('connect', async () => {
    await c.goto('/'); await c.getByTestId('v6-today').waitFor(); await b(c, /Students$/).last().click(); await c.waitForTimeout(800); await c.getByText('Mira S').first().click(); await c.waitForTimeout(800);
    await b(c, /Connect Mira S/).click(); await c.getByLabel('Parent’s email', { exact: true }).fill(parent); await c.getByRole('checkbox', { name: /I checked this email/ }).click(); await b(c, 'Make the invitation').click(); await b(c, 'Copy the invitation').click(); await c.waitForTimeout(500);
    const text = await c.evaluate(() => navigator.clipboard.readText()); await px.goto(text.match(/https?:\S+/)![0]);
    await b(px, 'Create an account').click(); await px.getByLabel('Email address').first().fill(parent); await px.locator('input[type=password]').nth(0).fill(PASS); await px.locator('input[type=password]').nth(1).fill(PASS); await px.getByRole('button', { name: /Create/ }).last().click(); await px.waitForTimeout(2500);
    await px.getByLabel('Your parent name').fill('Farah Test'); await px.getByLabel('Family name').fill('Test family'); await b(px, 'Create my family space').click(); await b(px, 'Add a different child').click(); await px.getByLabel(/child.*name|name/i).last().fill('Mira'); await b(px, 'Save child and continue').click(); await px.waitForTimeout(1500);
    await b(px, 'Review coach invitation').click(); await px.getByRole('checkbox', { name: 'This is the right coach and child' }).click(); await b(px, /Request|Send|Ask|Connect/).last().click(); await px.waitForTimeout(2000);
    await c.goto('/'); await c.getByTestId('v6-today').waitFor(); await b(c, /Students$/).last().click(); await c.waitForTimeout(800); await c.getByText('Mira S').first().click(); await c.waitForTimeout(800); await b(c, /Connect Mira S/).click(); await c.getByRole('checkbox', { name: /I checked that this is/ }).click(); await b(c, 'Yes, connect them').click(); await c.waitForTimeout(1500);
  });
  const sees = async (t: string) => { await b(px, 'Refresh family records').click(); await px.waitForTimeout(1500); return (await px.locator('body').innerText()).includes(t); };
  const home = async () => { await c.goto('/'); await c.getByTestId('v6-today').waitFor(); await c.waitForTimeout(500); };
  let n = 0;
  await step('broadcast', async () => { await home(); await b(c, /Classes$/).last().click(); await c.waitForTimeout(700); await c.getByRole('button', { name: /Beginners/ }).first().click(); await b(c, /Send broadcast message/).click();
    for (const [t, stop] of [['Om was brilliant today', true], ['Jo led the warm-up', true], ['Anand was great today', true], ['Zoe was kind', true], ['Bring crayons from home', false]] as [string, boolean][]) { await c.getByLabel('Your message').fill(t); await c.waitForTimeout(250); const off = await b(c, 'Approve and send').isDisabled(); say(off === stop ? 'ok ' : 'BAD', 'broadcast', JSON.stringify(t), off ? 'refused' : 'allowed'); if (n++ < 3) await c.screenshot({ path: `${SHOTS}rtp-b${n}.png` }); }
    await b(c, 'Approve and send').click(); await c.waitForTimeout(1500); say('harmless one reaches the parent', await sees('Bring crayons from home')); });
  for (const [t, who, stop] of [['Anand was great today', 'Whole group', true], ['Om was great today', 'Whole group', true], ['Drew a circle with Anand', 'Mira S', true], ['Drew a circle with Om', 'Mira S', true], ['The children showed joy today', 'Whole group', true], ['We painted five blue kites', 'Whole group', false], ['Mira drew nine green kites', 'Mira S', false]] as [string, string, boolean][]) await step('feedback' + n++, async () => {
    await home(); await b(c, /Feedback$/).last().click(); await b(c, /Type$/).click(); await b(c, who).or(c.getByRole('radio', { name: who, exact: true })).first().click(); await c.getByLabel('Write feedback').fill(t); await b(c, 'Preview message').click(); await c.waitForTimeout(700); if (n === 6 || n === 8) await c.screenshot({ path: `${SHOTS}rtp-f${n}-review.png` });
    const send = b(c, 'Approve and send'), can = await send.count() > 0 && await send.isEnabled(); if (can) await send.click(); await c.waitForTimeout(1500); const seen = await sees(t); await c.screenshot({ path: `${SHOTS}rtp-f${n}.png` });
    say(seen === !stop ? 'ok ' : 'BAD', 'feedback for', who, JSON.stringify(t), seen ? 'the parent of Mira reads it' : 'not at the parent', '| screen:', (await words(c)).slice(0, 260)); });
  await px.screenshot({ path: SHOTS + 'rtp-parent.png', fullPage: true });
  await step('server', async () => { const token = await c.evaluate(() => Object.values(localStorage).map(v => { try { return JSON.parse(v).access_token; } catch { return null; } }).find(Boolean)); const [batch] = sql(`select b.id from batches b join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${coach}' limit 1`);
    const sig = sql(`select pg_get_function_arguments(oid) from pg_proc where proname='send_batch_announcement'`); say('server function', sig.join(' ; ')); writeFileSync(SHOTS + 'rtp-token.json', JSON.stringify({ token, batch })); });
  say('stored', sql(`select body from batch_announcements x join academies a on a.id=x.academy_id join auth.users u on u.id=a.owner_id where u.email='${coach}'`).join(' // ')); say('E', [...new Set(log)].join(' | ').slice(0, 900)); writeFileSync(SHOTS + 'rtp-names.txt', out.join('\n'));
});
