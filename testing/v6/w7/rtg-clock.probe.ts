import { test } from '@playwright/test';
import { b, sql } from './real';
import { all, coach, kids, marks, openAtt, say, settled, shot, step, tab, walk } from './rtg-kit';
test.use({ timezoneId: 'Asia/Kolkata' });
test('an hour and past midnight without a connection', async ({ page, context }) => {
  test.setTimeout(300_000); await page.clock.install({ time: new Date() }); page.clock.resume; 
  const { a } = await coach(page, 'clk', 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners, Mon Tue Wed Thu Fri Sat Sun 9am Advanced'); kids(a, 'Advanced', ['Kabir']);
  say(sql(`select to_char(starts_at at time zone 'Asia/Kolkata','Dy DD HH24:MI'), b.name from class_sessions s join batches b on b.id=s.batch_id where s.academy_id='${a}' order by starts_at limit 6`));
  for (const n of ['today', 'classes', 'class', 'plan', 'prep', 'students', 'student', 'feedback', 'fees', 'growth', 'glance', 'notif', 'academy', 'settings']) await step(n, async () => { await walk(page, n); await page.waitForTimeout(400); if (/today|classes|class|plan|glance|notif/.test(n)) say('on', n, (await all(page)).slice(0, 330)); });
  await openAtt(page, 'Beginners'); await context.setOffline(true); await b(page, 'Present').first().click(); await b(page, 'Absent').last().click(); await b(page, 'Done').click(); await page.waitForTimeout(600); say('marked offline', (await all(page)).slice(0, 300));
  const visit = async (w: string, list: string[]) => { for (const n of list) await step(`${w} ${n}`, async () => { const ms = await walk(page, n); await page.waitForTimeout(500); await shot(page, `clk-${w}-${n}`); say(w, n, ms, (await all(page)).slice(0, 330)); }); };
  await walk(page, 'today'); await page.clock.fastForward(65 * 60_000); await page.waitForTimeout(1500); say('today left open +1h', (await all(page)).slice(0, 300)); await shot(page, 'clk-1h-open');
  await visit('1h', ['today', 'classes', 'class', 'students', 'student', 'fees', 'glance', 'notif', 'settings']);
  await walk(page, 'today'); const ist = new Date(await page.evaluate(() => Date.now()) + 5.5 * 3600_000), mins = 24 * 60 - ist.getUTCHours() * 60 - ist.getUTCMinutes() + 10; await page.clock.fastForward(mins * 60_000); await page.waitForTimeout(1500); say('today left open past midnight', (await all(page)).slice(0, 300)); await shot(page, 'clk-mid-open');
  await visit('mid', ['today', 'classes', 'class', 'plan', 'prep', 'students', 'student', 'feedback', 'fees', 'growth', 'glance', 'observe', 'notif', 'academy', 'settings', 'page']);
  say('before', marks(a), 'rows', sql(`select count(*) from attendance where academy_id='${a}'`)); const posts: string[] = []; page.on('request', r => { if (r.method() === 'POST' && /rpc|attendance/.test(r.url()) && /attend/.test(r.url())) posts.push(r.url().split('/v1/')[1]); });
  await context.setOffline(false); await page.waitForTimeout(4000); say('online', marks(a), sql(`select count(*), count(distinct student_id) from attendance where academy_id='${a}'`), posts, (await all(page)).slice(0, 200)); await walk(page, 'today'); await page.waitForTimeout(1200); say('today', (await all(page)).slice(0, 300)); await shot(page, 'clk-online'); void settled; void tab;
});
