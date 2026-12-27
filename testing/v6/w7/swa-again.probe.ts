// Lane SWA, 13781 and 13792 at 43252a777. Expected, written first: Try again while still broken keeps the message back; once the spellings arrive a saved spelling is refused and harmless words go, word for word, once;
// leaving during the check copies nothing and marks nothing; spellings 2 s late: the check waits and then judges; only the children's request dropped: a word stands there at once. Local only.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
const D = '/tmp/w7/swa/', m = JSON.parse(readFileSync(D + 'main.json', 'utf8')), HI = 'बल्लू ने आज अच्छा गाया', OK = 'Hello Priya, see you on Saturday.';
const say = (...x: unknown[]) => console.log('>>', x.map(v => (typeof v === 'string' ? v : JSON.stringify(v))).join(' '));
test('again', async ({ browser }) => {
  test.setTimeout(300_000); const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); p.setDefaultTimeout(8000);
  let mode = 'fail'; await signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 });
  await p.route(/rpc\/v6_child_spellings/, async r => { if (mode === 'fail') return r.abort(); if (/^\d+$/.test(mode)) await new Promise(x => setTimeout(x, Number(mode))); await r.continue().catch(() => 0); });
  await p.route(/rest\/v1\/(students|enrolments)\b/, r => (mode === 'kids' ? r.abort() : r.continue()));
  const s = p.getByTestId('v6-sheet'), go = s.getByRole('button', { name: /^Approve/ }), state = async () => ((await s.count()) ? (await s.innerText()).replace(/\s*\n\s*/g, ' | ').replace(/^.*Your message/, '').slice(0, 330) + (await go.isDisabled() ? ' [grey]' : ' [on]') : 'closed') + ' copied: ' + await p.evaluate(() => navigator.clipboard.readText()) + ' status: ' + sql(`select status from visitor_requests where parent_first_name='Priya' and coach_user_id=(select id from auth.users where email='${m.owner}')`)[0];
  const open = async (md: string, text: string) => { mode = md; sql(`begin; update visitor_requests set status='new' where coach_user_id=(select id from auth.users where email='${m.owner}'); commit`); await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.evaluate(() => navigator.clipboard.writeText('(empty)')); await b(p, 'Menu').click(); await p.waitForTimeout(500); await p.getByRole('button', { name: /Enquiries/ }).first().click(); await p.getByLabel('Reply to Priya').first().click(); await s.locator('textarea').last().fill(text); };
  for (const text of [HI, OK]) {
    await open('fail', text); await p.waitForTimeout(1300); await go.click(); await p.waitForTimeout(800); await s.getByRole('button', { name: /^Try again/ }).click(); await p.waitForTimeout(800); say('again, still broken:', await state()); await p.screenshot({ path: `${D}shots/again-${text === HI ? 'hi' : 'ok'}.png` });
    mode = 'ok'; await s.getByRole('button', { name: /^Try again/ }).click(); await p.waitForTimeout(1500); say('again, repaired:', await state(), '| typed:', (await s.locator('textarea').last().inputValue()) === text); await p.screenshot({ path: `${D}shots/repaired-${text === HI ? 'hi' : 'ok'}.png` }); if (await go.isEnabled()) { await go.click(); await p.waitForTimeout(900); say('approved:', await state()); }
  }
  await open('6000', OK); await p.waitForTimeout(1200); const y0 = (await go.boundingBox())?.y; await go.click(); await p.waitForTimeout(500); say('during the check:', await state(), 'button moved', ((await go.boundingBox())?.y ?? 0) - (y0 ?? 0)); await p.screenshot({ path: `${D}shots/during.png` }); await s.getByRole('button', { name: 'Not now' }).click(); await p.waitForTimeout(7000);
  say('left during the check:', await state(), '| asks:', (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(-160));
  for (const text of [HI, OK]) { await open('2000', text); await p.waitForTimeout(300); if (await go.isEnabled()) await go.click(); await p.waitForTimeout(3500); say('2 s late:', await state()); }
  await open('kids', OK); for (const t of [300, 1500, 3000, 6000]) { await p.waitForTimeout(t); say('children dropped, after', t, await state()); if (t === 1500) await p.screenshot({ path: `${D}shots/kids.png` }); }
});
