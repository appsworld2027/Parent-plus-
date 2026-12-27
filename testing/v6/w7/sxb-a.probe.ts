// Lane SXB A: QA-DEF-13779, 13760, 13762 and 13764 on screen (seed: sxb_seed.py). Expected: 05-DECISIONS section 19.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql, watch } from './real';
import * as k from './sxb-kit';
const m = JSON.parse(readFileSync('/tmp/w7/sxb/main.json', 'utf8'));
const { say } = k;
const owner = `select id from auth.users where email='${m.owner}'`;
test('owner', async ({ page: p }) => {
  test.setTimeout(280_000); p.setDefaultTimeout(8000); const log = watch(p);
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200), await k.words(p, 700)); await k.shot(p, 'err-' + n); } };
  await signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 20000 });
  const note = async (who: string, t: string, id: string) => step(id, async () => { const w = await k.review(p, who, t); say(id, who, '|', t, '|', w.slice(0, 460)); await k.shot(p, id); const s = b(p, /^Approve and send/); if (await s.count() && await s.first().isEnabled()) { await s.first().click(); await p.waitForTimeout(1800); say(id, 'after', await k.words(p, 420)); await k.shot(p, id + '-after'); } });
  await note('Tara Roy', 'तारा रॉय ने आज अच्छा गाया', 'n1-own-unspelt');
  await note('Tara Roy', 'तारा बोस ने आज अच्छा गाया', 'n2-other');
  await note('Kiran Patel', 'किरण पटेल ने आज अच्छा गाया', 'n3-last-name');
  await note('Kiran Patel', 'किरण पटेल ने आज अच्छा गाया', 'n4-last-name-again');
  await note('Mira Das', 'मीरा दास ने आज अच्छा गाया', 'n5-13760-own');
  await note('Mira Das', 'मीरा सेन ने आज अच्छा गाया', 'n6-13760-other');
  await note('Whole group', 'ऍड्रियन ने आज अच्छा गाया', 'n7-13762');
  await step('private', async () => { await k.openChild(p, 'Tara Roy'); await b(p, /Messages with/).first().click(); await p.waitForTimeout(1200); for (const [t, id] of [['तारा रॉय ने आज अच्छा गाया', 'p1-own'], ['तारा बोस के साथ गाया', 'p2-other']] as const) { await p.locator('textarea:visible').fill(t); await p.waitForTimeout(600); const s = b(p, 'Send message'), off = await s.isDisabled(); if (!off) await s.click(); await p.waitForTimeout(1500); say(id, t, off ? 'button off' : 'pressed', (await k.words(p, 1600)).slice(-420)); await k.shot(p, id); } });
  say('db notes', sql(`select o.note, o.status from observations o where o.academy_id='${m.ac}'`)); say('db messages', sql(`select body from family_messages where academy_id='${m.ac}'`));
  say('E owner', [...new Set(log)].join(' | ').slice(0, 600));
});
test('invited coach', async ({ page: p }) => {
  test.setTimeout(200_000); p.setDefaultTimeout(8000); const log = watch(p);
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200), await k.words(p, 700)); await k.shot(p, 'err-' + n); } };
  await signIn(p, m.coach); await p.getByTestId('v6-today').waitFor({ timeout: 20000 });
  await step('kept', async () => { await k.openChild(p, 'Adrian'); await p.waitForTimeout(800); say('coach, Adrian', await k.question(p) || 'nothing asked', await k.words(p, 900)); await k.shot(p, 'c1-kept'); });
  await step('own', async () => { await k.openChild(p, 'Leon'); await b(p, /^In your language/).first().click(); await p.waitForTimeout(700); await p.locator('input:visible').last().fill('लिओन'); await b(p, /^Save/).last().click(); await p.waitForTimeout(1200); if (await b(p, 'Save it').count()) { await b(p, 'Save it').click(); await p.waitForTimeout(1000); } say('coach corrects own', k.spelt(m.ac)); await k.shot(p, 'c2-own'); });
  await step('meanwhile', async () => { await k.openChild(p, 'Karen'); say('coach, Karen', await k.question(p) || 'nothing asked'); await k.shot(p, 'c3-asked');
    sql(`insert into coach_private.child_spellings(student_id,script,written,name_hash,written_by) values('${m.kids.Karen}','devanagari','कॅरेन',coach_private.spelling_name_hash('Karen'),(${owner}))`);
    await b(p, /^Use |^Yes|कै|कॅ|क/).first().click(); await p.waitForTimeout(1500); say('coach answers after the owner', await k.words(p, 1000)); await k.shot(p, 'c4-meanwhile'); say(k.spelt(m.ac)); await k.openChild(p, 'Karen'); await p.waitForTimeout(900); say('opened again', await k.words(p, 900)); await k.shot(p, 'c5-again'); });
  say('E coach', [...new Set(log)].join(' | ').slice(0, 600));
});
