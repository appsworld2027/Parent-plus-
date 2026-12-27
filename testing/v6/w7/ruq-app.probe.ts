// Q301: V6-ACT-52, two quick taps on "Approve and send all", and "Review one by one"; fixtures (nobody but the test answers).
import { test } from '@playwright/test';
import * as W6 from '../w6-support';
import { b } from './real';
import { OUT, note } from './ruq-kit';
const tables = { voice_drafts: [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: [{ id: 'i1', student_id: null, text: 'Today the group worked well together.', status: 'pending', scope: 'batch', name_unclear: false, flag_category: null }, { id: 'i2', student_id: 'k1', text: 'Showed real focus today.', status: 'pending', scope: 'student', name_unclear: false, flag_category: null }] }] };
for (const [how, name] of [['all', 'Approve and send all'], ['one', 'Review one by one']] as const) test(`approve ${how}`, async ({ page }) => { await W6.openToday(page, W6.SUBJECTS[0], { tables }); const n = (await W6.calls(page)).length; if (how === 'all') await b(page, name).dblclick(); else await b(page, name).click(); await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}stage/approve-${how}.png` }); note('app', { how, calls: (await W6.calls(page)).slice(n).filter(c => !/^(get|list)_/.test(c[0])), words: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 500)) }); });
