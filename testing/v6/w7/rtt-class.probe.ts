// Lane RTT: the message to a class: a name, look-alikes, a clean text; changed words, a second class, a double tap; cancel, move, back on.
import { test } from '@playwright/test';
import { b } from './real';
import { home, into, main, msgs, phone, say, seed, steps, tab } from './rtt-kit';
const v = seed('one');
test('class message', async ({ browser }) => { test.setTimeout(170_000); const p = await phone(browser), s = steps(p, 'cm'); await into(p, v.owner);
  const open = async (name = 'Beginners') => { await home(p); await tab(p, 'Classes'); await p.waitForTimeout(1200); if (name === 'Advanced') await b(p, /tomorrow|25/i).first().click().catch(() => {}); await b(p, new RegExp(name)).first().click(); await b(p, /Send broadcast message/).first().click(); await p.waitForTimeout(400); };
  const box = p.getByLabel('Your message'), go = main(p, 'Approve and send'), can = async () => say('   can send:', await go.isEnabled(), 'db:', msgs(v.b));
  await s('open', () => open()); await s('name', () => box.fill('Rohan danced well today')); await can();
  await s('gu', () => box.fill('પાણીની બોટલ અને ટુવાલ લાવજો')); await can();
  const two = 'Please ask Rohanbhai and Karthikeyan for the keys'; await s('two', () => box.fill(two)); await can(); await box.press('Control+Enter'); await box.press('Enter'); await can(); await box.fill(two);
  await s('two-no1', () => b(p, 'No, an ordinary word').click()); await can(); await s('two-yes2', () => b(p, 'Yes').click()); await can(); say('words kept:', await box.inputValue());
  await s('changed', () => box.fill(two + '.')); await can(); await s('back-same', () => box.fill(two)); await can(); await box.fill(two + ' now'); await b(p, 'No, an ordinary word').click(); await p.waitForTimeout(300); await b(p, 'No, an ordinary word').click(); await p.waitForTimeout(300); await s('answered'); await can();
  await s('sent', async () => { await go.dblclick(); }, 1800); say('db', msgs(v.b)); await s('again', () => open()); await s('again-words', () => box.fill(two + ' now')); await can();
  await s('adv', () => open('Advanced')); await s('adv-words', () => box.fill(two + ' now')); await can(); });
