// Lane SVC B: QA-DEF-13760 on screen (seed: svc_seed.py), the own child without a spelling, and the rest of 13767, 13775, 13776. Expected: 05-DECISIONS section 19.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql, watch } from './real';
import * as k from './svc-kit';
const m = JSON.parse(readFileSync('/tmp/w7/svc/main.json', 'utf8'));
test('b', async ({ page: p }) => {
  test.setTimeout(560_000); p.setDefaultTimeout(8000); const log = watch(p), { say } = k;
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200), await k.words(p, 700)); await k.shot(p, 'err-' + n); } };
  await signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 20000 });
  const seen = (t: string) => sql(`select o.status, s.name from observations o left join observation_recipients r on r.observation_id=o.id left join students s on s.id=r.student_id where o.academy_id='${m.ac}' and o.note=$q$${t}$q$`).join(';');
  const note = async (who: string, t: string, id: string) => step(id, async () => { const w = await k.review(p, who, t); say(id, who, '|', t, '|', w.slice(0, 420)); await k.shot(p, id); const s = b(p, /^Approve and send/); if (await s.count() && await s.first().isEnabled()) { await s.first().click(); await p.waitForTimeout(1800); say(id, 'after', (await k.words(p, 400))); await k.shot(p, id + '-after'); } });
  await note('Mira Das', 'मीरा दास ने आज अच्छा गाया', 'n1-own');
  await note('Mira Das', 'मीरा सेन ने आज अच्छा गाया', 'n2-other');
  await note('Mira Das', 'मीरा और सेन ने गाया', 'n3-last');
  await note('Tara Roy', 'तारा रॉय ने आज अच्छा गाया', 'n4-own-unspelt');
  await note('Tara Roy', 'तारा रॉय ने आज अच्छा गाया', 'n5-own-unspelt-again');
  await note('Tara Bose', 'तारा बोस ने अच्छा गाया', 'n6-own-spelt');
  const priv = async (t: string, id: string) => step(id, async () => { await k.openChild(p, 'Mira Das'); await b(p, /Messages with/).first().click(); await p.waitForTimeout(1200); await p.locator('textarea:visible').fill(t); await p.waitForTimeout(500); const s = b(p, 'Send message'), off = await s.isDisabled(); if (!off) await s.click(); await p.waitForTimeout(1500); say(id, t, off ? 'button off' : 'pressed', (await k.words(p, 1200)).slice(-420)); await k.shot(p, id); });
  await priv('मीरा दास और रिया ने आज अच्छा गाया', 'p1-both-sisters'); await priv('मीरा सेन के साथ गाया', 'p2-other'); await priv('आज सेन ने गाया', 'p3-last');
  say('db messages', sql(`select body from family_messages where academy_id='${m.ac}'`)); say('db notes', sql(`select o.note, o.status from observations o where o.academy_id='${m.ac}'`));
  await step('typed', async () => { for (const [n, w] of [['Nandini', 'नन्दनी'], ['Justin', 'जस्टिन'], ['Balwinder', 'बल्लू'], ['Kabir', 'कबिर']]) { await k.add(p, [n]); await b(p, /Another way|Write it/).click(); await p.waitForTimeout(300); await p.getByLabel(`${n} in your language`).fill(w); await p.waitForTimeout(300); await b(p, 'Add these students').click(); await p.waitForTimeout(700); if (n === 'Justin') await k.shot(p, 't-typed'); say('typed', n, w, 'added:', sql(`select count(*) from students where academy_id='${m.ac}' and name='${n}'`), 'screen', (await k.words(p, 900)).slice(0, 700)); await p.waitForTimeout(1500); say('db', k.spelt(m.ac)); } });
  await step('focus', async () => { await k.openChild(p, 'Justin'); say('asked', await k.question(p) || 'nothing'); await k.shot(p, 't-asked-again'); await b(p, 'Another way').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(500); const at = () => p.evaluate(() => { const e = document.activeElement as HTMLElement; return e.tagName + '/' + (e.getAttribute('aria-label') || e.innerText || '').slice(0, 40).replace(/\n/g, ' '); }); say('focus after Another way', await at()); await p.keyboard.press('Control+A'); await p.keyboard.type('जस्टीन'); await p.keyboard.press('Tab'); say('tab', await at()); await p.keyboard.press('Enter'); await p.waitForTimeout(700); say('after Save', await at(), (await k.words(p, 3000)).match(/[^|]*sound[^|]*/i)?.[0] ?? ''); if (await b(p, 'Save it').count()) { await b(p, 'Save it').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1200); } say('saved', k.spelt(m.ac), 'focus', await at()); await p.keyboard.press('Tab'); say('next tab', await at()); await k.shot(p, 't-after-save'); });
  await step('sheetline', async () => { await k.openClass(p); await b(p, /Send broadcast message/).click(); await p.getByLabel('Your message').fill('कबीर ने अच्छा गाया'); await p.waitForTimeout(700); say('class sheet', (await k.words(p, 4000)).slice(-400)); });
  say('E', [...new Set(log)].join(' | ').slice(0, 700));
});
