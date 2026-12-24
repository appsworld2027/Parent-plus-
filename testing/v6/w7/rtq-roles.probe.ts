// Lane RTQ: QA-DEF-13318 and TRACE V6-R-20, 13495, 13567: what the owner, a coach and the administrator are offered and what the database then does.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
import { buttons, child, home, phone, steps, tab, text } from './rtc';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtq/main.json', 'utf8'));
for (const role of ['admin', 'coach', 'owner']) test(role, async ({ browser }) => { test.setTimeout(200_000); const p = await phone(browser), s = steps(p, '../rtq/' + role, 600); await signIn(p, v[role]); await p.getByTestId('v6-today').waitFor({ timeout: 15000 }).catch(() => {}); await s('today', undefined, 1500); console.log('  B:', await buttons(p));
  await home(p); await s('classes', () => tab(p, 'Classes'), 1500); console.log('  B:', await buttons(p)); 
  const days = p.locator('button,[role=button]').filter({ hasText: /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/ }); console.log('  days', await days.count());
  await s('empty', () => p.getByRole('button', { name: /Sun(day)?,? ?27|27/ }).first().click(), 900); console.log('  B:', await buttons(p));
  await home(p); await tab(p, 'Classes'); await p.waitForTimeout(1200); await s('sheet', () => p.getByRole('button', { name: /Beginners/ }).first().click(), 900); console.log('  B:', (await buttons(p)).slice(-600));
  await home(p); await s('students', () => tab(p, 'Students'), 1200); console.log('  B:', (await buttons(p)).slice(0, 500)); await home(p); await s('child', () => child(p, 'Mira')); const m = p.getByText(/Tap for messages|Updates you approve/).first(); if (await m.count()) await s('child-tap', async () => { await m.scrollIntoViewIfNeeded(); await m.click(); }, 900);
  await home(p); const a = b(p, /Mark attendance|See attendance|Attendance/).first(); if (await a.count()) { await s('att', () => a.click(), 1500); console.log('  B:', await buttons(p)); await s('att-tap', () => p.getByText('Ira Bose').first().click(), 700); } else console.log('  no attendance button on Today');
  console.log('  attendance rows now', sql(`select count(*) from attendance where session_id='${v.now}'`)); });
