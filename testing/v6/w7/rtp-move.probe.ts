// Retest lane RTP: QA-DEF-13319 and 13362 (move, and the times parents read), 13392 (family messages), 13368 (a very long name).
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b, SHOTS, signIn, sql } from './real';
const S = JSON.parse(readFileSync(SHOTS + 'rtp-state.json', 'utf8')); const out: string[] = [], say = (...x: unknown[]) => { const l = x.join(' '); out.push(l); console.log(l); };
const words = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ');
test('move', async ({ page: c }) => {
  test.setTimeout(120_000); const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200)); say((await words(c)).slice(-300)); await c.screenshot({ path: `${SHOTS}rtp-err-${n}.png` }); } };
  await signIn(c, S.coach); await c.getByTestId('v6-today').waitFor(); await b(c, /Classes$/).last().click(); await c.waitForTimeout(900);
  await step('move', async () => { await b(c, /^Sat /).first().click(); await c.waitForTimeout(500); await c.getByRole('button', { name: /^9.*Mira and Kabir/ }).first().click(); await b(c, /^Reschedule/).first().click(); await c.waitForTimeout(500); await c.getByText('Tue 29', { exact: true }).last().click(); await c.getByLabel('New time').fill('4:30 PM'); await c.waitForTimeout(300); await c.screenshot({ path: SHOTS + 'rtp-move.png' }); await b(c, 'Move and tell parents').click(); await c.waitForTimeout(1800); say('after move', (await words(c)).slice(-200)); });
  say('announcements', sql(`select body from batch_announcements x join academies a on a.id=x.academy_id join auth.users u on u.id=a.owner_id where u.email='${S.coach}' order by x.created_at desc limit 1`).join(' // '));
  await step('messages', async () => { await b(c, /Students$/).last().click(); await c.waitForTimeout(800); await c.getByText('Mira S').first().click(); await b(c, /Messages with Mira S/).click(); await c.waitForTimeout(1500); say('messages', (await words(c)).slice(0, 500)); await c.screenshot({ path: SHOTS + 'rtp-messages.png' }); });
  await step('long', async () => { sql(`update students set name='Venkatanarasimharajuvaripeta Subrahmanyeswararao Lakshminarayanan' where name='Jo Dias' and academy_id=(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${S.coach}')`); await c.goto('/'); await c.getByTestId('v6-today').waitFor(); await b(c, /Feedback$/).last().click(); await b(c, /Type$/).click(); await c.waitForTimeout(700); say('widest point', await c.evaluate(() => Math.max(...[...document.querySelectorAll('button,[role=button]')].map(e => e.getBoundingClientRect().right)))); await c.screenshot({ path: SHOTS + 'rtp-long.png' }); });
  writeFileSync(SHOTS + 'rtp-move.txt', out.join('\n'));
});
