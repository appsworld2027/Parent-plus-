// P296 round 3: 13557 to 13560 on screen: add an idea first (idea, idea2), approve the course, then read the plans of the next classes in order. EXPECTED: expected-types.ts, DEFECTS.
import { readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, signIn, sql } from '../real';
const DIR = process.env.SMART_SHOTS!, st = JSON.parse(readFileSync(process.env.SMART_F!, 'utf8')) as Record<string, { email: string }>;
test.describe.configure({ timeout: 90_000 });
for (const k of Object.keys(st).filter(x => !process.env.ONLY || process.env.ONLY.split(',').includes(x))) test(k, async ({ browser }) => { const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, timezoneId: 'Asia/Kolkata' })).newPage(); p.setDefaultTimeout(9000);
  const words = async (w = 1100) => { await p.waitForTimeout(w); return (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '); }, home = async () => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(800); }, shot = (n: string) => p.screenshot({ path: `${DIR}Q296h-${k}--${n}.png`, fullPage: true });
  const ac = sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${st[k].email}'`)[0];
  const theme = async (n: string, picture = false) => { await home(); await p.getByRole('button', { name: /open plan/i }).first().click(); const w = await words(); if (picture) await shot(n); return `${w.split(' | ')[2]} ${/THEME \| ([^|]*)/.exec(w)?.[1]}`; };
  await signIn(p, st[k].email); await p.getByTestId('v6-today').waitFor();
  if (k.startsWith('idea')) { await home(); await b(p, /Try this today/).first().click(); await p.waitForTimeout(1000); await b(p, /Add to my next class/).click(); await p.waitForTimeout(1000); }
  const before = await theme('before', true); await home(); await b(p, /Pick a course|Take the ready course/).click(); await p.waitForTimeout(1000); const weeks = [...(await words()).matchAll(/Week \d \| ([^|]*)/g)].map(m => m[1].trim()); await b(p, /Use this course/).first().click(); await b(p, /Approve and use it|Approve the course/).first().click(); await words(1500); await shot('approved');
  const plans = [await theme('first', true)];
  // Time passes in whole days: the classes, the approval and what was saved move back until the next class is over.
  for (let i = 2; i <= 5; i++) { const d = Number(sql(`select ceil(extract(epoch from (min(starts_at)-now()+interval '2 hours'))/86400) from class_sessions where academy_id='${ac}' and status='scheduled' and starts_at>now()`)[0]);
    for (const n of [d + 3000, -3000]) sql(`update class_sessions set starts_at=starts_at-interval '${n} days', ends_at=ends_at-interval '${n} days' where academy_id='${ac}'`); sql(`set session_replication_role=replica; update batch_teaching_paths set created_at=created_at-interval '${d} days' where academy_id='${ac}'; update session_plans set created_at=created_at-interval '${d} days', updated_at=updated_at-interval '${d} days' where session_id in (select id from class_sessions where academy_id='${ac}')`); plans.push(await theme('class' + i, i === 2)); }
  console.log(`=> ${k} before: ${before}\n   weeks: ${weeks.join(' / ')}\n   next five: ${plans.join(' / ')}`); });
