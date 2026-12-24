// Lane RTK (round 9): once, after "Confirm my week", the app stood on Notifications instead of "Your profile is ready". How often, and what was on screen before?
import { test } from '@playwright/test';
import { b, onboard } from './real';
import { phone } from './rtc';
import { route } from './rtd-kit';
for (let i = 0; i < Number(process.env.RTK_N ?? 5); i++) test(`confirm ${i}`, async ({ browser }) => {
  test.setTimeout(60_000); const p = await phone(browser), log: string[] = []; let on = false;
  const spy = (async () => { let last = ''; while (!p.isClosed()) { if (on) { const r = await route(p).catch(() => 'gone'); if (r !== last) { log.push(r); last = r; } } await new Promise(r => setTimeout(r, 60)); } })();
  try { await onboard(p, { email: `rtk-w${i}${Date.now().toString(36)}@example.test`, name: 'Ananya Rao', gender: 'Female', subjects: ['Gymnastics'], week: 'Mon 4pm Sunshine Group, Tue 4pm Toddlers, Wed 4pm Ages 6-8, Thu 4pm Ages 13+' }, async n => { if (n === 'week') { on = true; await p.waitForTimeout(i % 2 ? 700 : 50); } }); console.log(i, 'fine', log.join(' > ')); } catch (e) { console.log(i, 'FAILED', String(e).split('\n')[0], log.join(' > '), (await p.locator('body').innerText()).slice(0, 200).replace(/\n/g, ' | ')); await p.screenshot({ path: `/tmp/claude-0/s/088294314898/scratchpad/shots/rtk/confirm-${i}.png` }); }
  await p.close(); await spy; void b;
});
