// Lane RTT: cancel, move and back on; a second answer in the same sheet; a class whose own name looks like a child's.
import { test } from '@playwright/test';
import { b, sql } from './real';
import { home, into, main, msgs, phone, say, seed, steps, tab } from './rtt-kit';
const v = seed('one');
test('cancel and move', async ({ browser }) => { test.setTimeout(200_000); const p = await phone(browser), s = steps(p, 'dy', 520); await into(p, v.owner);
  const open = async (what: RegExp, day = 'Fri') => { await home(p); await tab(p, 'Classes'); await p.waitForTimeout(1200); await b(p, new RegExp('^' + day)).first().click(); await p.waitForTimeout(400); await b(p, /Beginners/).first().click(); await b(p, what).first().click(); await p.waitForTimeout(400); };
  const why = p.getByLabel('Reason for parents'), state = () => say('   db', sql(`select status, starts_at, notice_state from class_sessions where batch_id='${v.b}' order by starts_at`).map(x => x.replace(/\t/g, ' ')), msgs(v.b));
  await s('cancel', () => open(/^Cancel/)); say(await p.locator('input:visible,textarea:visible').evaluateAll(e => e.map(x => x.getAttribute('aria-label'))));
  const field = p.getByTestId('v6-sheet').locator('input,textarea').first(); void why;
  await s('c-name', () => field.fill('Rohan has a match')); say('can', await main(p, /^Cancel/).isEnabled()); await s('c-clean', () => field.fill('Heavy rain')); say('can', await main(p, /^Cancel/).isEnabled());
  await s('c-look', () => field.fill('Hall key is with Rohanbhai')); say('can', await main(p, /^Cancel/).isEnabled()); state(); await s('c-yes', () => b(p, 'Yes').click()); say('can', await main(p, /^Cancel/).isEnabled());
  await field.fill('The hall key is with Rohanbhai'); await s('c-no', () => b(p, 'No, an ordinary word').click()); await s('c-done', () => main(p, /^Cancel/).click(), 1800); state();
  await s('restore', () => open(/Put it back/)); await s('r-no', () => b(p, 'No, an ordinary word').click({ timeout: 800 }).catch(() => say('   no question')) as Promise<unknown>); await s('r-done', () => main(p, /Put it back|back on/i).click(), 1800); state();
  await s('move', () => open(/Reschedule/, 'Sat')); const tm = p.getByTestId('v6-sheet').locator('input').first(); await s('m-time', () => tm.fill('6:15 pm')); await s('m-done', () => main(p, /^(Move|Reschedule)/).click(), 1800); state();
  sql(`update batches set name='Rohanbhai group' where id='${v.b}'`); await s('m2', async () => { await home(p); await tab(p, 'Classes'); await p.waitForTimeout(1200); await b(p, /^Sat/).first().click(); await p.waitForTimeout(400); await b(p, /Rohanbhai/).first().click(); await b(p, /Reschedule/).first().click(); await p.waitForTimeout(400); await tm.fill('7:15 pm'); });
  sql(`update batches set name='Beginners' where id='${v.b}'`); });
