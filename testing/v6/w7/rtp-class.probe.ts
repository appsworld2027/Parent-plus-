// Retest lane RTP: QA-DEF-13319. What another child's parent reads when a class is named after children: cancel, put back, move, and the class card itself.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b, PASS, SHOTS, signIn, sql, watch } from './real';
const S = JSON.parse(readFileSync(SHOTS + 'rtp-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const out: string[] = [], say = (...x: unknown[]) => { const l = x.join(' '); out.push(l); console.log(l); };
const words = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ');
test('class name', async ({ browser }) => {
  test.setTimeout(200_000); const c = await (await browser.newContext(o)).newPage(), px = await (await browser.newContext(o)).newPage(), log = watch(c);
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200)); say('   screen', (await words(c)).slice(-500)); await c.screenshot({ path: `${SHOTS}rtp-err-${n}.png` }); } };
  const open = async () => { await c.goto('/'); await c.getByTestId('v6-today').waitFor(); await b(c, /Classes$/).last().click(); await c.waitForTimeout(900); await b(c, /^Sat /).first().click(); await c.waitForTimeout(500); await c.getByRole('button', { name: /^9.*Mira and Kabir/ }).first().click(); await c.waitForTimeout(400); };
  const told = async (n: string) => { await b(px, 'Refresh family records').click(); await px.waitForTimeout(1800); const p = await words(px); say(n, '| parent reads:', JSON.stringify(p.match(/[^|]*(?:Class update|cancel|moved|back on)[^|]*/gi) ?? []), '| the word Kabir at:', JSON.stringify(p.match(/[^|]*\|[^|]*Kabir[^|]*/g) ?? [])); await px.screenshot({ path: `${SHOTS}rtp-parent-${n}.png`, fullPage: true }); };
  await signIn(c, S.coach); await c.getByTestId('v6-today').waitFor(); await px.goto('/parent'); await px.getByLabel('Email address').first().fill(S.parent); await px.locator('input[type=password]').first().fill(PASS); await b(px, 'Sign in').click(); await b(px, 'Refresh family records').waitFor();
  if (!process.env.W7_AFTER) await step('cancel', async () => { await open(); await b(c, /^Cancel the class/).first().click(); await c.locator('input:visible,textarea:visible').last().fill('The hall is closed'); await c.waitForTimeout(300); await c.screenshot({ path: SHOTS + 'rtp-cancel.png' }); await b(c, 'Cancel and tell parents').click(); await c.waitForTimeout(1800); }); if (!process.env.W7_AFTER) await told('cancel');
  await step('back', async () => { await open(); await b(c, /Put the class back on/).first().click(); await c.waitForTimeout(500); await b(c, /tell parents/i).last().click(); await c.waitForTimeout(1800); }); await told('back');
  await step('move', async () => { await open(); await b(c, /^Reschedule/).first().click(); await c.waitForTimeout(500); say('move sheet', (await words(c)).slice(-420)); const f = c.locator('input:visible'); say('fields', await f.count(), await f.evaluateAll(e => e.map(x => (x.getAttribute('aria-label') ?? '') + '=' + (x as HTMLInputElement).value).join(';'))); await c.screenshot({ path: SHOTS + 'rtp-move.png' });
    await b(c, /^Sun/).last().click(); await c.waitForTimeout(300); await b(c, /tell parents/i).last().click(); await c.waitForTimeout(1800); }); await told('move');
  const who = `a.id=x.academy_id join auth.users u on u.id=a.owner_id where u.email='${S.coach}'`; for (const t of sql(`select table_name||'.'||column_name from information_schema.columns where table_schema='public' and column_name in ('body','reason','message') and table_name ~ 'announce|session|notice'`)) say('column', t);
  say('announcements', sql(`select body from batch_announcements x join academies a on ${who}`).join(' // ')); say('E', [...new Set(log)].join(' | ').slice(0, 600)); writeFileSync(SHOTS + 'rtp-class.txt', out.join('\n'));
});
