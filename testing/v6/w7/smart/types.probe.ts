// P296 round 3: Today, Growth, Menu, Settings and Ideas of the 13 coach types on real local services (types_seed.py). Judged by hand against expected-types.ts.
import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { b, signIn, watch } from '../real';
const DIR = process.env.SMART_SHOTS!, st = JSON.parse(readFileSync(process.env.SMART_TYPES!, 'utf8')) as Record<string, { email: string; name: string }>;
const words = async (p: Page, wait = 900) => { await p.waitForTimeout(wait); return (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/^coachplus\. \| [^|]+\| 🔔 \| ☰ \| /, '').replace(/ \| 🏠 \| Today \| 📅.*?Feedback( \||$)/, ' '); };
test.describe.configure({ timeout: 100_000 });
for (const [k, who] of Object.entries(st)) test(k, async ({ page }) => {
  page.setDefaultTimeout(6000); const log = watch(page), say = (w: string, x: string, n = 1000) => console.log(`=> ${k} ${w}: ${x.slice(0, n)}`), shot = (n: string) => page.screenshot({ path: `${DIR}Q296d-${k}--${n}.png` });
  const home = async () => { await page.goto('/'); await words(page, 1800); };
  await signIn(page, who.email); await words(page, 3000); say('Today', await words(page), 1500); await shot('today'); await page.mouse.move(195, 500); await page.mouse.wheel(0, 2500); await page.waitForTimeout(400); await shot('today-end');
  if (k === 'p11') return;
  await b(page, /^Menu/).first().click(); say('Menu', await words(page), 520); await b(page, /Settings/).first().click(); const s = await words(page); say('Settings', /Coach type[^|]*/.exec(s)?.[0] ?? 'NO TYPE', 200);
  await home(); const g = b(page, /^Growth/); if (await g.count()) { await g.last().click(); say('Growth', await words(page, 1300), 520); await b(page, /opportunities/).first().click(); say('Opportunities', await words(page, 1300), 700); await shot('opps'); await page.goBack(); await words(page, 500); await b(page, /At a glance/i).first().click(); say('Glance', await words(page, 1300), 500); } else say('Growth', 'no door on Today');
  await home(); await b(page, /Classes$/).last().click(); say('Classes', await words(page, 1300), 420); await shot('classes'); await b(page, /Students$/).last().click(); say('Students', await words(page, 1000), 300); await b(page, /Feedback$/).last().click(); say('Feedback', await words(page, 1300), 300);
  if (log.length) say('errors', log.slice(0, 5).join(' ; '), 700);
});
