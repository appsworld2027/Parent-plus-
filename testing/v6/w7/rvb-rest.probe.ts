// Lane RVB 2, 3 and 6: private message, the owner reading an invited coach's note, the class sheet in one go, Back, and V6 off.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql, watch } from './real';
import * as k from './rvb-kit';
const m = JSON.parse(readFileSync(k.OUT + '../main.json', 'utf8'));
test('rest', async ({ page: p, browser }) => {
  test.setTimeout(400_000); p.setDefaultTimeout(8000); const log = watch(p), { say } = k;
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200), await k.words(p, 600)); await k.shot(p, 'err-' + n); } };
  await signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 20000 });
  await step('answer', async () => { await k.openChild(p, 'Balvinder Singh'); if (await k.question(p)) { await b(p, 'Another way').click(); await p.getByLabel(/in your language/).fill('बल्लू'); await b(p, 'Save').click(); await p.waitForTimeout(900); } say('M', k.spelt(m.ac)); });
  await step('sheet', async () => { await k.tab(p, 'Classes'); await p.waitForTimeout(700); await b(p, /Beginners/).first().click(); await b(p, /Send broadcast message/).click(); await p.getByLabel('Your message').fill('बल्लू ने अच्छा गाया'); await p.waitForTimeout(500); say('M1 class sheet without a reload', await b(p, 'Approve and send').isDisabled(), (await k.words(p, 2500)).slice(-300)); await k.shot(p, '51-sheet-same-visit');
    await b(p, 'Not now').click(); await b(p, /^Cancel the class/).click(); await p.getByLabel(/^Reason/).fill('बल्लू बीमार है'); await p.waitForTimeout(500); say('M2 cancel', await b(p, 'Cancel and tell parents').isDisabled(), (await k.words(p, 2500)).slice(-300)); });
  await step('private', async () => { for (const t of ['मीरा ने बल्लू के साथ गाया', 'मीरा ने अच्छा गाया']) { await k.openChild(p, 'Meera'); await b(p, /Messages with Meera/).click(); await p.waitForTimeout(1200); await p.locator('textarea:visible').fill(t); await p.waitForTimeout(500); const s = b(p, 'Send message'), off = await s.isDisabled(); if (!off) await s.click(); await p.waitForTimeout(1500); say('M3 private', t, off, (await k.words(p, 900)).slice(100)); await k.shot(p, off ? '25-private' : '25-private-ok'); } });
  await step('owner', async () => { await p.goto('/'); await p.waitForTimeout(2500); await b(p, /otif|🔔/).first().click(); await p.waitForTimeout(1500); say('M4 inbox', await k.words(p, 500)); await b(p, /approve|saved|message from|to send/i).first().click(); await p.waitForTimeout(2000); say('M5', await k.words(p, 900)); await k.shot(p, '29-owner-saved'); });
  await step('off', async () => { const q = await (await browser.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true })).newPage(); q.setDefaultTimeout(8000); await q.goto('http://127.0.0.1:18093/'); await q.waitForTimeout(2500); say('O', await k.words(q, 300)); await b(q, /account|Sign in/).first().click().catch(() => undefined); await q.waitForTimeout(700); await q.getByLabel(/Email/).first().fill(m.owner); await q.locator('input[type=password]').first().fill('fictional-pass-9'); await b(q, /^(Sign in|Log in)/).last().click(); await q.waitForTimeout(5000); say('O1', await k.words(q, 700)); await k.shot(q, '52-off'); say('O tabs', await q.locator('[role=tab],[role=button],button').evaluateAll(x => x.map(e => (e.getAttribute('aria-label') || (e as HTMLElement).innerText).slice(0, 30)).join(' · ').slice(0, 900))); });
  say('E', [...new Set(log)].join(' | ').slice(0, 500));
});
