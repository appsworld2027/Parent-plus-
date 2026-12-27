// Lane SXA 3 (QA-DEF-13759). Expected, written first: with the spellings late or not to be had, a class is never cancelled, moved or put back with words that parents then cannot be told; the coach reads why, and a second try or other words work; English words go at once; Tell parents always ends in a message that goes. Local only.
import { test } from '@playwright/test';
import * as k from './sxa-kit';
const { b, say } = k, m = k.main(), NETS = (process.env.NETS ?? 'slow2,slow6,drop,e500').split(',') as k.Net[], PART = process.env.PART ?? 'cmpt';
test('change', async ({ page: p }) => {
  test.setTimeout(550_000); p.setDefaultTimeout(8000); const name = (n: string) => k.sql(`update batches set name='${n}' where id='${m.b}'`), S = 'जस्टिन', C = /Beginners|जस्टिन|चित्र|your class/i;
  for (const [n, w] of [['Balwinder', 'बलविंदर'], ['Meera', 'मीरा'], ['Kabir', 'कबीर'], ['Zubin', 'ज़ुबिन'], ['Justin', S]] as const) k.spell(m, n, w);
  const reset = (off = false) => { k.rest(m); k.sql(`delete from class_reschedules where batch_id='${m.b}'; delete from class_sessions where batch_id='${m.b}'; insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) select gen_random_uuid(),'${m.ac}','${m.b}',(date_trunc('day',now() at time zone 'Asia/Kolkata')+interval '1 day 10 hours') at time zone 'Asia/Kolkata',(date_trunc('day',now() at time zone 'Asia/Kolkata')+interval '1 day 11 hours') at time zone 'Asia/Kolkata','scheduled'`); if (off) k.sql(`update class_sessions set status='cancelled', cancel_reason='Rain', notice_state='sent' where batch_id='${m.b}'`); };
  const open = async () => { await k.home(p); await k.tab(p, 'Classes'); await p.waitForTimeout(150); await b(p, new RegExp('^' + k.dn(1))).first().click(); await b(p, C).first().click(); };
  await k.signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); say('==== CHANGE', PART, NETS);
  const go = async (tag: string, re: RegExp) => {
    const n = k.sent(m).length, now = () => `${k.cls(m)[0]} | sent ${k.sent(m).slice(n).join(' / ') || 'none'}`; await p.waitForTimeout(300);
    for (let i = 1; i <= 3; i++) { if (!await k.sheet(p).count()) break; const btn = b(p, re).last(); if (i === 2) { await k.net(p, 'fast'); await p.waitForTimeout(700); } if (await btn.isDisabled()) { say(tag, i, 'OFF', await k.sheetWords(p, 330), '=>', now()); await k.shot(p, `change-${tag}-${i}`); break; } const t0 = Date.now(), r = await k.press(p, re, 13000); say(tag, `press ${i}${i > 1 ? ' (names read)' : ''}, ${Date.now() - t0} ms:`, r, '=>', now()); await k.shot(p, `change-${tag}-${i}`); }
    if (/not_sent|pending|failed/.test(k.cls(m)[0]) || /changed|cancelled/.test('')) { /* told below */ }
    await k.net(p, 'fast');
  };
  for (const net of NETS) {
    for (const [w, reason] of [['saved', `${S} बीमार है`], ['harmless', 'बारिश है'], ['english', 'Heavy rain']] as const) if (PART.includes('c')) await k.step(p, `cancel-${net}-${w}`, async () => { reset(); name('Beginners'); await k.net(p, net); await open(); await b(p, /^Cancel the class/).click(); await p.getByLabel(/^Reason/).fill(reason); await go(`cancel-${net}-${w}`, /^Cancel (and tell|the class)/); });
    for (const [w, title] of [['saved', `${S} की कला`], ['harmless', 'चित्रकला'], ['english', 'Beginners']] as const) {
      if (PART.includes('m')) await k.step(p, `move-${net}-${w}`, async () => { reset(); name(title); await k.net(p, net); await open(); await b(p, /^Reschedule/).first().click(); await p.getByLabel('New time').fill('8pm'); await go(`move-${net}-${w}`, /^Move (and tell|the class)/); });
      if (PART.includes('p')) await k.step(p, `back-${net}-${w}`, async () => { reset(true); name(title); await k.net(p, net); await open(); await b(p, /^Put the class back/).first().click(); await go(`back-${net}-${w}`, /^Put /); });
      if (PART.includes('t')) await k.step(p, `tell-${net}-${w}`, async () => { reset(); name(title); k.sql(`update class_sessions set status='cancelled', cancel_reason='${w === 'english' ? 'Rain' : w === 'saved' ? S + ' बीमार है' : 'बारिश है'}', notice_state='not_sent' where batch_id='${m.b}'`); await k.net(p, net); await open(); await b(p, /^Tell parents/).first().click(); await go(`tell-${net}-${w}`, /^Approve and send/); });
    }
  }
  name('Beginners');
});
