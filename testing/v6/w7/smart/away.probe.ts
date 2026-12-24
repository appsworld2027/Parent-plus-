// P296 round 6: QA-DEF-13618 and 13614 on real local services. EXPECTED: expected-856.ts.
import { readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, signIn } from '../real';
const DIR = process.env.SMART_SHOTS!, st = JSON.parse(readFileSync(process.env.SMART_F!, 'utf8')) as Record<string, { email: string }>;
test.describe.configure({ timeout: 90_000 });
for (const k of Object.keys(st)) test(k, async ({ browser }) => { const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, timezoneId: 'Asia/Kolkata' })).newPage(); p.setDefaultTimeout(9000); const words = async (w = 1500) => { await p.waitForTimeout(w); return (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/^coachplus\. \| [^|]+\| 🔔 \| ☰ \| /, '').replace(/ \| 🏠 \| Today \| 📅[^]*?Feedback/, ''); }, shot = (n: string) => p.screenshot({ path: `${DIR}Q296p-${k}--${n}.png` });
  await signIn(p, st[k].email); await p.getByTestId('v6-today').waitFor(); console.log(`=> ${k} first: ${(await words(2500)).slice(0, 230)}`); await shot('first');
  if (k.startsWith('a')) { const go = b(p, /Pick up with your next class/).first(); if (await go.count()) { await go.click(); await words(); } await p.goto('/'); await p.getByTestId('v6-today').waitFor(); const w = await words(2200); console.log(`=> ${k} then: ${w.slice(0, 120)} ... ${/[^|]*in a row[^|]*/.exec(w)?.[0] ?? 'no weeks in a row'}; ${/[^|]*this week[^|]*/.exec(w)?.[0] ?? '-'}`); await shot('then'); }
  await b(p, /^Menu/).first().click(); await words(700); await b(p, /Growth/).first().click(); console.log(`=> ${k} growth: ${(await words(2000)).slice(0, 210)}`); await shot('growth'); await b(p, /At a glance/i).first().click().catch(() => undefined); console.log(`=> ${k} glance: ${(await words()).slice(0, 260)}`); await shot('glance');
  if (!k.startsWith('a')) { await p.goBack(); await words(700); await b(p, /schedule observations/i).first().click(); console.log(`=> ${k} observe: ${(await words()).slice(0, 420)}`); await shot('observe'); } });
