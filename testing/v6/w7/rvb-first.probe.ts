// Lane RVB 1: a new coach writes Hindi, the list is typed in English. Expected (05-DECISIONS 19): not asked before the first message; asked after it, one child at a time, once.
import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { b, signIn, sql, watch } from './real';
import * as k from './rvb-kit';
test('first', async ({ page: p, browser }) => {
  test.setTimeout(560_000); p.setDefaultTimeout(9000); const email = k.mail('a'), log = watch(p), { say } = k;
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200), await k.words(p, 500)); await k.shot(p, 'err-' + n); } };
  const a = await k.start(p, email); writeFileSync(k.OUT + 'a.txt', email); say('coach', email, a);
  await step('add5', async () => { await k.add(p, ['Rohan', 'Justin', 'Fathima', 'Balwinder', 'Meera']); say('1 before any message, asked:', await k.question(p) || 'nothing'); await k.shot(p, '01-add-new-coach'); await k.addNow(p); });
  await step('child0', async () => { await k.openChild(p, 'Rohan'); say('1b child screen before any message:', await k.question(p) || 'nothing'); });
  await step('review1', async () => { say('2 review, first Hindi text:', await k.review(p, 'Whole group', 'आज सबने बहुत अच्छा काम किया')); await k.shot(p, '02-review-unanswered'); });
  await step('review1b', async () => { say('2b note for Rohan:', await k.review(p, 'Rohan', 'आज बहुत अच्छा काम किया')); });
  await step('bc', async () => { const r = await k.broadcast(p, 'कल सब रंग लेकर आना'); say('3 class message', r.off, r.screen.slice(0, 500)); await k.shot(p, '03-broadcast'); });
  await step('child1', async () => { for (const n of ['Rohan', 'Justin', 'Fathima', 'Balwinder', 'Meera']) { await k.openChild(p, n); say('4', await k.question(p) || 'nothing'); if (n === 'Rohan') await k.shot(p, '04-child-asked'); } });
  await step('accept', async () => { await k.openChild(p, 'Rohan'); await b(p, 'रोहन').click(); await p.waitForTimeout(1200); say('5 accept', k.spelt(a), '|', await k.words(p)); await k.shot(p, '05-child-answered'); });
  await step('correct', async () => { await k.openChild(p, 'Fathima'); await b(p, 'Another way').click(); await p.waitForTimeout(400); await k.shot(p, '06-another-way'); say('6 field', await k.words(p)); await p.getByLabel('Fathima in your language').fill('फ़ातिमा'); await b(p, 'Save').click(); await p.waitForTimeout(1000); say('6b', k.spelt(a)); });
  await step('skip', async () => { await k.openChild(p, 'Justin'); await b(p, 'Skip').click(); await p.waitForTimeout(1000); say('7 skip', k.spelt(a), '|', await k.words(p)); await k.shot(p, '07-skipped'); });
  await step('again', async () => { for (const n of ['Rohan', 'Justin', 'Fathima']) { await k.openChild(p, n); say('8 after reload', n, await k.question(p) || 'nothing'); } });
  await step('phone2', async () => { const q = await (await browser.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true })).newPage(); q.setDefaultTimeout(9000); await signIn(q, email); await q.getByTestId('v6-today').waitFor(); for (const n of ['Rohan', 'Justin', 'Balwinder']) { await k.openChild(q, n); say('9 second phone', n, await k.question(q) || 'nothing'); } await q.context().close(); });
  await step('review2', async () => { say('10 review after', await k.review(p, 'Whole group', 'आज सबने बहुत अच्छा काम किया')); await k.shot(p, '10-review-half'); });
  await step('addmore', async () => { await k.add(p, ['Kabir', 'Diya', 'Om', 'अनाया']); await k.shot(p, '11-add-asked'); for (let i = 0; i < 6; i++) { const q = await k.question(p); say('11 add', q || 'nothing'); if (!q) break; if (i === 1) await b(p, 'Skip').click(); else await p.getByText(k.ask).first().locator('xpath=..').getByRole('button').first().click(); await p.waitForTimeout(500); } await k.addNow(p); await p.waitForTimeout(1500); say('11b', k.spelt(a)); });
  await step('gujarati', async () => { const r = await k.broadcast(p, 'કાલે બધા રંગ લઈને આવજો'); say('12 gujarati', r.off, r.screen.slice(0, 300)); await k.openChild(p, 'Rohan'); say('12b Rohan', await k.question(p) || 'nothing'); await k.shot(p, '12-gujarati'); await p.getByText(k.ask).first().locator('xpath=..').getByRole('button').first().click(); await p.waitForTimeout(1200); say('12c', k.spelt(a), '|', await k.words(p)); await k.shot(p, '13-two-languages'); });
  say('E', [...new Set(log)].join(' | ').slice(0, 900));
});
