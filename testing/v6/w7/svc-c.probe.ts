// Lane SVC C: QA-DEF-13720 on screen, both ways (seed: svc_urdu_seed.py). Expected: asked in the script the coach writes in; unanswered and skipped children stand in the "could not check" line on Review; answered: the text is refused.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, watch } from './real';
import * as k from './svc-kit';
const m = JSON.parse(readFileSync('/tmp/w7/svc/urdu-seed.json', 'utf8')) as Record<string, { mail: string; ac: string }>;
const CASES = [['uh', ['عائشہ', 'یوسف', 'زینب'], 'आयशा', ['आयशा ने आज अच्छा गाया', 'आयशा को शाबाश'], 'यूसुफ़ ने अच्छा गाया'], ['hu', ['आयशा', 'यूसुफ़', 'ज़ैनब'], 'عائشہ', ['عائشہ نے آج اچھا گایا', 'عائشہ کو شاباش'], 'یوسف نے اچھا گایا']] as const;
for (const [id, kids, own, texts, skipped] of CASES) test(id, async ({ page: p }) => {
  test.setTimeout(280_000); p.setDefaultTimeout(8000); const log = watch(p), { say } = k;
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', id, n, String(e).split('\n')[0].slice(0, 200), await k.words(p, 700)); await k.shot(p, `err-${id}-${n}`); } };
  const look = async (t: string, n: string) => { const w = await k.review(p, 'Whole group', t); say(id, n, '|', w.slice(0, 520)); await k.shot(p, `${id}-${n}`); };
  await signIn(p, m[id].mail); await p.getByTestId('v6-today').waitFor({ timeout: 20000 });
  await step('asked', async () => { for (const c of kids) { await k.openChild(p, c); say(id, 'asked', await k.question(p) || 'nothing'); if (c === kids[0]) await k.shot(p, `${id}-asked`); } });
  await step('unanswered', () => look(texts[0], 'unanswered'));
  await step('skip', async () => { await k.openChild(p, kids[1]); await b(p, 'Skip').click(); await p.waitForTimeout(1000); say(id, k.spelt(m[id].ac)); await look(skipped, 'skipped'); });
  await step('answer', async () => { await k.openChild(p, kids[0]); await b(p, /Another way|Write it/).click(); await p.locator('input:visible').last().fill(own); await b(p, /^Save/).last().click(); await p.waitForTimeout(1000); if (await b(p, 'Save it').count()) { say(id, 'second press asked'); await b(p, 'Save it').click(); await p.waitForTimeout(1000); } say(id, k.spelt(m[id].ac)); await look(texts[0], 'answered'); const s = b(p, /^Approve and send/).first(); if (await s.isEnabled()) { await s.click(); await p.waitForTimeout(1500); } say(id, 'after Approve', (await k.words(p, 500)).slice(0, 420)); await look(texts[1], 'answered2'); });
  await step('own', async () => { const w = await k.review(p, kids[0], texts[0]); say(id, 'own note', w.slice(0, 420)); await b(p, /^Approve and send/).first().click(); await p.waitForTimeout(1500); say(id, 'own sent', (await k.words(p, 80))); });
  await step('sheet', async () => { await k.openChild(p, kids[0]); await b(p, /^In your language/).first().click(); await p.waitForTimeout(900); await k.shot(p, `${id}-sheet`); });
  say(id, 'E', [...new Set(log)].join(' | ').slice(0, 300));
});
