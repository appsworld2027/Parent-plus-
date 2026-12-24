// Lane RTT: feedback typed and quick, to the group and to one child; Back, a reload, a double tap, Enter.
import { test } from '@playwright/test';
import { b } from './real';
import { home, into, main, notes, phone, say, seed, steps, tab } from './rtt-kit';
const v = seed('one');
test('feedback', async ({ browser }) => { test.setTimeout(230_000); const p = await phone(browser), s = steps(p, 'fb', 480); await into(p, v.owner);
  const db = () => say('   db', notes(v.ac)), form = async (who: string, words: string) => { await home(p); await tab(p, 'Feedback'); await p.waitForTimeout(1500); await p.getByRole('tab', { name: /Type/ }).or(p.getByRole('radio', { name: /Type/ })).or(b(p, /Type$/)).first().click(); await b(p, who).first().click(); await p.getByLabel('Write feedback').fill(words); await b(p, 'Preview message').click(); await p.waitForTimeout(500); };
  const send = main(p, 'Approve and send'), no = b(p, 'No, an ordinary word');
  await s('g-name', () => form('Whole group', 'Rohan led the warm up')); await s('g-name-send', () => send.click(), 900); db();
  await s('g-look', () => form('Whole group', 'Thank you Rohanbhai for the hall')); await s('g-look-send', () => send.dblclick(), 900); await send.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(600); db();
  await s('g-look-yes', () => b(p, 'Yes').click()); await s('g-edit', () => b(p, /^Edit/).click()); say('words', await p.getByLabel('Write feedback').inputValue().catch(() => 'none'));
  await s('g-again', () => b(p, 'Preview message').click()); await no.click(); await p.reload(); await s('g-reload', undefined, 2500); db();
  await s('g-look2', () => form('Whole group', 'Thank you Rohanbhai for the hall')); await no.click(); await s('g-sent', () => send.dblclick(), 2000); db();
  await s('g-clean', () => form('Whole group', 'Everyone kept a steady beat')); await s('g-clean-sent', () => send.click(), 1800); db();
  await s('k-name', () => form('Karthik Iyer', 'Karthika kept a steady beat')); await s('k-own', () => form('Karthik Iyer', 'Karthik kept a steady beat')); await s('k-own-sent', () => send.click(), 1800); db();
  await s('k-ta', () => form('கார்த்திக் Raja', 'கார்த்திகாவுக்கு நன்றி')); await s('k-ta2', () => form('கார்த்திக் Raja', 'கார்த்திகா நன்றாக ஆடினார்')); await s('k-ta3', () => form('கார்த்திக் Raja', 'கார்த்திக் நன்றாக ஆடினார்')); await s('k-ta3-sent', () => send.click(), 1800); db(); });
