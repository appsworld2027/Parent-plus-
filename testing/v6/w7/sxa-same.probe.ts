// Lane SXA 5 (QA-DEF-13784, the opposite). Expected, written first: names and words in the same letters (all English, or all Hindi) show no line and are never held up while the request for the spellings fails. Local only.
import { test } from '@playwright/test';
import * as k from './sxa-kit';
const { b, say } = k, m = k.main();
test('same letters', async ({ page: p }) => {
  test.setTimeout(400_000); p.setDefaultTimeout(8000); k.sql(`delete from coach_private.child_spellings where student_id in (select id from students where academy_id='${m.ac}')`); await k.signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); say('==== SAME');
  const HI: Record<string, string> = { Balwinder: 'बलविंदर', Meera: 'मीरा', Justin: 'जस्टिन', Kabir: 'कबीर', Zubin: 'ज़ुबिन' };
  for (const [tag, words, reason, title, own] of [['english', 'Lovely singing today', 'Heavy rain', 'Beginners', 'Meera sang well'], ['hindi', 'आज सबने अच्छा गाया', 'बारिश है', 'चित्रकला', 'मीरा ने अच्छा गाया']] as const) {
    for (const [n, id] of Object.entries(m.kids)) k.sql(`update students set name='${tag === 'hindi' ? HI[n] : n}' where id='${id}'`); k.rest(m); k.clear(m); const M = tag === 'hindi' ? 'मीरा' : 'Meera';
    k.sql(`update batches set name='${title}' where id='${m.b}'; delete from class_sessions where batch_id='${m.b}'; insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) select gen_random_uuid(),'${m.ac}','${m.b}',(date_trunc('day',now() at time zone 'Asia/Kolkata')+interval '1 day 10 hours') at time zone 'Asia/Kolkata',(date_trunc('day',now() at time zone 'Asia/Kolkata')+interval '1 day 11 hours') at time zone 'Asia/Kolkata','scheduled'`);
    for (const net of ['drop', 'slow6'] as const) { await k.net(p, net); const A = '^Approve and send';
      await k.step(p, `${tag}-${net}-sheet`, async () => { k.sql(`update class_sessions set status='scheduled', notice_state='none', cancel_reason=null where batch_id='${m.b}'`); await k.day(p, 1, new RegExp(title)); await b(p, /Send broadcast message/).click(); await p.getByLabel('Your message').fill(words); say(tag, net, 'sheet', await k.track(p, A, '^Not now', 2500)); await k.shot(p, `same-${tag}-${net}-sheet`); say('  ', (await k.press(p, /^Approve and send/)).slice(0, 160)); });
      await k.step(p, `${tag}-${net}-cancel`, async () => { await k.day(p, 1, new RegExp(title)); await b(p, /^Cancel the class/).click(); await p.getByLabel(/^Reason/).fill(reason); say(tag, net, 'cancel', await k.track(p, '^Cancel and', '^Not now', 1500), (await k.press(p, /^Cancel and/)).slice(0, 160), k.cls(m)[0]); });
      await k.step(p, `${tag}-${net}-group`, async () => { await k.review(p, 'Whole group', words); say(tag, net, 'group', await k.track(p, A, '^Edit', 1500)); await k.shot(p, `same-${tag}-${net}-group`); await b(p, /^Approve and send/).click(); await p.waitForTimeout(2000); say('  ', await k.where(p)); });
      await k.step(p, `${tag}-${net}-private`, async () => { await k.openChild(p, M); await b(p, new RegExp('Messages with ' + M)).click(); await p.locator('textarea:visible').last().fill(own); say(tag, net, 'private', await k.track(p, '^Send message', '^Block', 2000)); const n = k.priv(m); await b(p, 'Send message').click(); await p.waitForTimeout(1500); say('   sent', Number(k.priv(m)) - Number(n)); await k.shot(p, `same-${tag}-${net}-private`); });
      await k.net(p, 'fast'); }
  }
  for (const [n, id] of Object.entries(m.kids)) k.sql(`update students set name='${n}' where id='${id}'`); k.sql(`update batches set name='Beginners' where id='${m.b}'`);
});
