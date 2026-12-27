// Lane RTL: QA-DEF-13318 and TRACE V6-SCR-26, V6-SCR-27, V6-R-20: what the owner, a coach and the administrator are offered.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
import { buttons, child, home, phone, steps, tab, text } from './rtc';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtl/main.json', 'utf8'));
for (const role of ['admin', 'coach', 'owner']) test(role, async ({ browser }) => { test.setTimeout(200_000); const p = await phone(browser), s = steps(p, '../rtl/' + role, 700); await signIn(p, v[role]); await p.getByTestId('v6-today').waitFor({ timeout: 15000 }).catch(() => {}); await s('today', undefined, 1500); console.log(await buttons(p));
  const m = b(p, /Mark attendance|See attendance|Attendance/).first(); if (await m.count()) { await s('att', () => m.click(), 1500); console.log(await buttons(p)); await s('att-tap', () => p.getByText('Ira Bose').first().click(), 700); }
  await home(p); await s('students', () => tab(p, 'Students'), 1200); console.log(await buttons(p)); if (await b(p, /Add students/).count()) { await s('add', () => b(p, /Add students/).last().click(), 1000); console.log(await buttons(p)); }
  await home(p); await s('child', () => child(p, 'Mira')); console.log(await buttons(p));
  await home(p); await s('classes', () => tab(p, 'Classes'), 1200); console.log(await buttons(p)); await s('empty-day', () => p.getByRole('button', { name: /^Sun 27|Sun, 27|27/ }).first().click(), 1000); console.log(await buttons(p)); await s('empty-sheet', undefined, 200);
  await home(p); await tab(p, 'Classes'); await p.waitForTimeout(1000); await s('class-sheet', () => p.getByRole('button', { name: /Beginners/ }).first().click(), 800); console.log((await buttons(p)).slice(-500));
  await home(p); await s('feedback', () => tab(p, 'Feedback'), 1000); await home(p); await s('menu', () => b(p, 'Menu').first().click(), 600); console.log(await buttons(p));
  console.log('text', (await text(p)).length, sql(`select count(*) from attendance where session_id='${v.now}'`)); });
