// Lane RVB: the faults a second time, with a picture before the tap.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
import * as k from './rvb-kit';
const m = JSON.parse(readFileSync(k.OUT + '../main.json', 'utf8'));
test('repeat', async ({ page: p }) => {
  test.setTimeout(300_000); p.setDefaultTimeout(8000); const { say } = k;
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200), await k.words(p, 600)); } };
  await signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 20000 });
  await step('sheet', async () => { await k.openClass(p); await b(p, /Send broadcast message/).click(); await p.getByLabel('Your message').fill('जस्टिन ने आज सबसे अच्छा गाया'); await p.waitForTimeout(500); say('R1 sheet, Justin not answered', await b(p, 'Approve and send').isEnabled(), (await k.words(p, 2500)).slice(-160)); await k.shot(p, '60-sheet-no-line'); await b(p, 'Approve and send').click(); await p.waitForTimeout(1500); say('R1 db', sql(`select body from batch_announcements where academy_id='${m.ac}' order by created_at desc limit 1`)); });
  await step('review', async () => { say('R2 the same words on Review', (await k.review(p, 'Whole group', 'जस्टिन ने आज सबसे अच्छा गाया')).slice(60, 420)); await k.shot(p, '61-review-line'); });
  await step('rename', async () => { await k.openChild(p, 'Zubin'); await b(p, 'Another way').click(); await p.getByLabel(/in your language/).fill('ज़ुबिन'); await b(p, 'Save').click(); await p.waitForTimeout(900); say('focus after Save', await p.evaluate(() => document.activeElement?.tagName + ' ' + (document.activeElement?.getAttribute('aria-label') ?? ''))); await b(p, /^Correct the name/).click(); await p.waitForTimeout(400); await p.locator('input:visible').last().fill('Cyrus'); await b(p, /^Save/).last().click(); await p.waitForTimeout(3500); say('R3 renamed Cyrus', (await k.words(p, 600)).slice(150, 420)); await k.shot(p, '62-renamed'); await k.openChild(p, 'Cyrus'); say('R3 after a reload', await k.question(p) || 'nothing'); });
  await step('focus', async () => { await k.openChild(p, 'Justin'); const x = b(p, 'Another way'); await x.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(600); say('R4', await p.evaluate(() => document.activeElement?.tagName + ' ' + (document.activeElement?.getAttribute('aria-label') ?? '') + ' ' + document.activeElement?.getAttribute('data-testid'))); await p.keyboard.press('Tab'); say('R4 next Tab', await p.evaluate(() => (document.activeElement as HTMLElement)?.getAttribute('aria-label') ?? (document.activeElement as HTMLElement).innerText)); });
  await step('zoom', async () => { await p.setViewportSize({ width: 320, height: 1280 }); await k.openChild(p, 'Justin'); await p.evaluate(() => { (document.body.style as any).zoom = '2'; }); await p.waitForTimeout(500); await p.getByText(k.ask).first().evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await k.shot(p, '63-large'); });
});
