// Lane SVA 6: the spellings come 3 s after the sheet is opened. Expected, written first: a finger on its way to "Approve and send" still meets it.
import { test } from '@playwright/test';
import * as k from './sva-kit';
const { b, say } = k, m = k.main();
test('tap', async ({ page: p }) => {
  test.setTimeout(120_000); p.setDefaultTimeout(8000); k.spell(m, 'Balwinder', 'बलविंदर'); k.spell(m, 'Justin', null); k.sql(`update batches set name='Beginners' where id='${m.b}'; update broadcast_log set created_at=created_at-interval '2 days' where batch_id='${m.b}'`);
  await k.signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.route('**/rpc/v6_child_spellings*', async r => { if (r.request().method() === 'POST') await new Promise(z => setTimeout(z, 6000)); await r.continue().catch(() => undefined); });
  await k.day(p, 1); await b(p, /Send broadcast message/).click(); await p.getByLabel('Your message').fill('आज सबने अच्छा गाया'); await p.waitForTimeout(300); const a = (await b(p, /^Approve and send/).boundingBox())!; say('TAP before', a, await k.line(p, /^Approve and send/)); await p.getByText(k.LINE).waitFor({ timeout: 9000 }); await p.waitForTimeout(300); const n = (await b(p, 'Not now').boundingBox())!, before = k.sent(m).length; say('after: Approve', await b(p, /^Approve and send/).boundingBox(), 'Not now', n);
  await p.mouse.click(a.x + a.width / 2, a.y + a.height / 2); await p.waitForTimeout(2000); say('tapped where Approve was =>', await k.sheetWords(p), 'sent', k.sent(m).length - before); await b(p, /Send broadcast message/).click().catch(() => undefined); await p.waitForTimeout(500); say('opened again, words kept?', await p.getByLabel('Your message').inputValue().catch(() => '?'));
});
