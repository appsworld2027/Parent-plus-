// A saved idea, 20 days old: what does "Try this today" show on six days in a row? Control: the same coach without a saved idea. Expected: ideas change from day to day (V6-R-38: saved ideas rank higher, they do not take the place of all others).
import { test } from '@playwright/test';
import { at, button, openToday, SUBJECTS } from '../w6-support';
import { say, OUT, words } from './kit';
for (const saved of [true, false]) for (const d of [21, 22, 23, 24, 25, 26]) test(`${saved ? 'saved' : 'control'} ${d}`, async ({ page }) => {
  await openToday(page, SUBJECTS[0], { now: at(`2026-12-${d}`, '09:41'), tables: { coach_saved_items: saved ? [{ item_id: 'dr-a-fingerprint', state: 'saved', state_on: '2026-12-01', saved_on: '2026-12-01', times_aside: 0 }] : [] } });
  await button(page, 'Try this today').first().click(); await page.getByTestId('v6-try').waitFor(); await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}/shots/saved-${saved}-${d}.png` });
  say(`TRY ${saved ? 'saved' : 'control'} ${d}`, (await words(page)).slice(0, 110)); });
