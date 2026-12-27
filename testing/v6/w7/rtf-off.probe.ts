// Lane RTF 5: V6 switched off with the new SQL, and the trial texts (2). Run against 18093.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PASS, SHOTS, watch } from './real';
const S = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtf/state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const words = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ');
test('off', async ({ browser }) => { test.setTimeout(200_000); const c = await (await browser.newContext(o)).newPage(), log = watch(c);
  await c.goto('/'); await c.waitForTimeout(2000); console.log('0', (await words(c)).slice(0, 300));
  const ctl = () => c.evaluate(() => [...document.querySelectorAll('button,[role=button],[role=tab],a,input')].filter(e => (e as HTMLElement).offsetParent).map(e => e.getAttribute('aria-label') || (e.textContent || '').trim()).join(' · '));
  const acc = c.getByRole('button', { name: /already have an account|^Sign in|Log in/i }).first(); if (!await c.locator('input[type=password]').count() && await acc.count()) await acc.click(); await c.waitForTimeout(800);
  await c.locator('input:visible').first().fill(S.coach); await c.locator('input[type=password]').first().fill(PASS); await c.getByRole('button', { name: /^Sign in$/ }).last().click(); await c.waitForTimeout(5000);
  console.log('1', (await words(c)).slice(0, 900)); console.log('C', (await ctl()).slice(0, 1200)); await c.screenshot({ path: SHOTS + 'rtf-off-1.png' });
  for (const t of ['Classes', 'Schedule', 'Attendance', 'Students', 'Feedback', 'Speak', 'Studio', 'Space', 'Growth', 'More', 'Menu']) { const x = c.getByRole('button', { name: new RegExp(`(^|\\W)${t}$`) }).or(c.getByRole('tab', { name: new RegExp(`(^|\\W)${t}$`) })).last(); if (!await x.count() || !await x.isVisible()) continue; await x.click().catch(() => {}); await c.waitForTimeout(2000); console.log('##', t, (await words(c)).slice(0, 700)); console.log('  C', (await ctl()).slice(0, 900)); await c.screenshot({ path: `${SHOTS}rtf-off-${t}.png` }); }
  console.log('E', [...new Set(log)].join(' | ').slice(0, 900)); });
