// W7 lane PERB, part 3: the invited coach and the owner at the same time: a live class, attendance, feedback, who may see fees and staff.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, classNow, dump, signIn, watch } from './real';
const st = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', 'utf8'));
test('invited coach teaches', async ({ browser }) => {
  const c = await (await browser.newContext()).newPage(), log = watch(c); let n = 0; const d = (x: string, w = 1000) => dump(c, `perb-t${String(++n).padStart(2, '0')}-${x}`, w);
  const step = async (x: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 220)); } await d(x); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 700)); };
  await signIn(c, st.nehaMail); await c.getByTestId('v6-today').waitFor(); await d('today', 1500);
  console.log('live', classNow(st.owner, 10)); await c.reload(); await c.waitForTimeout(1500);
  if (await b(c, 'Sign in').count()) await signIn(c, st.nehaMail); await d('today-live', 1500);
  await step('classes', () => b(c, /Classes$/).last().click());
  await step('class', () => b(c, /^Open Beginners/).first().click());
  await step('attendance', () => b(c, /attendance/i).first().click());
  await step('marked', async () => { for (const x of await b(c, /present/i).all()) await x.click().catch(() => {}); });
  await step('saved', () => b(c, /^Done|^Save/).first().click());
  await step('students', () => b(c, /Students$/).last().click());
  await step('student', () => b(c, /Mira/).first().click());
  await step('feedback', () => b(c, /Feedback$/).last().click());
  await step('menu', () => b(c, 'Menu').click());
  for (const x of ['Your page', 'Enquiries', 'Marketing kit', 'Growth', 'Fees', 'Academy']) { await step('m-' + x.replace(/ /g, ''), () => b(c, new RegExp(x)).first().click()); await b(c, 'Back').first().click().catch(() => {}); await c.waitForTimeout(400); }
});
