// Lane RTU: what Om's family sees of the messages that name other children (18092), and the announcement form with V6 off (18093).
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PASS, b, sql } from './real';
import { enterOff, phone, text } from './rtw-all';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtu/look.json', 'utf8')), E = '/home/user/Parent-plus-/testing/results/2026-12-23/Q280-v6-w7-names2/evidence/';
test('family', async ({ page }) => {
  await page.goto('http://127.0.0.1:18092/parent'); await page.getByLabel('Email address').first().fill(v.p); await page.locator('input[type=password]').first().fill(PASS); await b(page, 'Sign in').click(); await b(page, 'Refresh family records').waitFor({ timeout: 20000 }); await page.waitForTimeout(2500);
  const at = page.getByText(/பிரியா/); console.log('seen', await at.count()); await at.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300); await page.screenshot({ path: `${E}Q280A-NRTU-01--family.png` });
});
test('announce off', async ({ browser }) => {
  const p = await phone(browser); await enterOff(p, v.c); const f = p.getByLabel('Announcement message'); if (!await f.count()) await b(p, /nnounce/).first().click(); if (await b(p, 'Batch Beginners').count()) await b(p, 'Batch Beginners').first().click();
  for (const [k, w] of [['name', 'Rohan danced well'], ['look', 'Please thank Rohanbhai for the hall'], ['clean', 'Bring red paper on Monday']]) { await f.fill(w); await b(p, 'Post announcement').click(); await p.waitForTimeout(1800); await b(p, 'Post announcement').scrollIntoViewIfNeeded(); const x = await text(p), i = x.search(/Post announcement/); console.log(k, '|', x.slice(Math.max(0, i - 250), i + 350)); if (k !== 'clean') await p.screenshot({ path: `${E}Q280A-13710--off-${k}.png` }); }
  console.log('db', JSON.stringify(sql(`select left(body,50) from batch_announcements where batch_id='${v.b}' order by created_at desc limit 2`)));
});
