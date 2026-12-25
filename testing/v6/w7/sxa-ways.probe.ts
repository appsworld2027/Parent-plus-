// Lane SXA 1 (QA-DEF-13758). Expected, written first: with Justin unanswered or skipped every way says "We could not check this name in your language: Justin" before approving, and blocks nothing; answered: the word is refused with itself shown, other words show no line; English words: no line.
import { test } from '@playwright/test';
import * as k from './sxa-kit';
const { b, say } = k, m = k.main(), S = process.env.STATE ?? 'open';
test('ways', async ({ page: p }) => {
  test.setTimeout(400_000); p.setDefaultTimeout(8000);
  for (const [n, w] of [['Balwinder', 'बलविंदर'], ['Meera', 'मीरा'], ['Kabir', 'कबीर'], ['Zubin', 'ज़ुबिन']] as const) k.spell(m, n, w); k.spell(m, 'Justin', S === 'open' ? undefined : S === 'skip' ? null : 'जस्टिन'); say('====', S, k.spelt(m));
  const T = S === 'answered' ? ['जस्टिन ने आज सबसे अच्छा गाया', 'आज सबने अच्छा गाया', 'Bring your colours tomorrow'] : ['जस्टिन ने आज सबसे अच्छा गाया', 'Bring your colours tomorrow'];
  await k.signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 });
  const each = async (tag: string, btn: RegExp, put: (t: string) => Promise<unknown>, texts = T) => { for (const [i, t] of texts.entries()) { await put(t); await p.waitForTimeout(500); const dis = await b(p, btn).last().isDisabled(); say(tag, JSON.stringify(t), '=>', await k.line(p, btn), dis ? '[button off]' : '[button on]', /No child is named/.test(await k.words(p)) ? '"No child is named" shown' : ''); await k.shot(p, `${S}-${tag}-${i}`); } };
  await k.step(p, 'message', async () => { await k.day(p, 1); await b(p, /Send broadcast message/).click(); await each('message', /^Approve and send/, t => p.getByLabel('Your message').fill(t)); });
  await k.step(p, 'cancel', async () => { await k.day(p, 1); await b(p, /^Cancel the class/).click(); await each('cancel', /^Cancel (and tell|the class)/, t => p.getByLabel(/^Reason/).fill(t)); });
  for (const [i, name] of ['जस्टिन की कला', 'Beginners'].entries()) { k.sql(`update batches set name='${name}' where id='${m.b}'`);
    await k.step(p, 'move' + i, async () => { await k.day(p, 1, /जस्टिन की|Beginners|Your class/); await b(p, /^Reschedule/).first().click(); await p.getByLabel('New time').fill('8pm'); await each('move' + i, /^Move (and tell|the class)/, async () => undefined, [name]); }); }
  k.sql(`update batches set name='Beginners' where id='${m.b}'`);
  await k.step(p, 'review', async () => { for (const [who, ts] of [['Whole group', T], ['Meera', ['मीरा ने जस्टिन के साथ गाया', 'Lovely singing today']], ['Justin', ['जस्टिन ने आज अच्छा गाया']]] as const) for (const [i, t] of ts.entries()) { await (who === 'Whole group' ? k.review(p, who, t) : k.reviewChild(p, who, t)); const btn = /^Approve and send/; say('review', who, t, '=>', await k.line(p, btn), await b(p, btn).last().isDisabled() ? '[button off]' : '[button on]', (await k.words(p)).match(/No child is named[^|]*|Group message[^|]*|Every family[^|]*|About “[^|]*/g)?.join(' / ') ?? ''); await k.shot(p, `${S}-review-${who.slice(0, 5)}-${i}`); } });
  await k.step(p, 'private', async () => { await k.openChild(p, 'Meera'); await b(p, /Messages with Meera/).click(); await p.waitForTimeout(1500); await each('private', /^Send message/, t => p.locator('textarea:visible').last().fill(t), ['मीरा ने जस्टिन के साथ गाया', 'Lovely singing today']); });
  k.rest(m); say('spelt', k.spelt(m)); say('classes', k.cls(m)); say('sent', k.sent(m));
});
