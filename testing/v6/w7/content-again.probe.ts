// Lane CNT: does the lesson move on? The same coach over the next classes, two classes of different ages, a confirmed course, two subjects, an idea after saving, no connection.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, onboard, sql } from './real';
const DIR = process.env.CNT_SHOTS ?? '/tmp/claude-0/s/088294314898/scratchpad/cnt/shots/', say = (x: string) => appendFileSync(`${DIR}again.txt`, `${x}\n`);
const mine = (email: string) => `s.academy_id=(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}')`;
const taught = (email: string) => sql(`update class_sessions set starts_at=starts_at-((extract(epoch from starts_at-now())/3600)::int+75)*interval '1 hour', ends_at=ends_at-((extract(epoch from starts_at-now())/3600)::int+75)*interval '1 hour', status='completed' where id=(select s.id from class_sessions s where ${mine(email)} and s.starts_at>now() order by s.starts_at limit 1) returning id`);
for (const [name, subjects, week] of [['Chess', ['Chess'], 'Mon Wed Fri 4pm Little Stars age 6, Tue Thu 5pm Teens age 14'], ['Football', ['Football'], 'Mon Wed Fri 4pm Under 7, Tue Thu 5pm Under 15'], ['Drawing and Chess', ['Drawing & Art', 'Chess'], 'Mon Wed Fri 4pm Drawing, Tue Thu 5pm Chess']] as const) test(`again ${name}`, async ({ page, context }) => {
  const email = `cnt-again-${name.toLowerCase().replace(/\W+/g, '-')}-${Date.now().toString(36)}@example.test`, id = name.toLowerCase().replace(/\W+/g, '-');
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', subjects: subjects.filter(x => x !== 'Chess') as string[], week }, async n => { if (n === 'profile' && subjects.includes('Chess' as never)) { await page.getByText('+ Other').click(); await page.getByRole('checkbox', { name: 'Chess', exact: true }).click(); } });
  if (name !== 'Drawing and Chess') { await page.getByText(/^(Explore|Open) →/).first().click(); await b(page, 'Use this course').click(); await b(page, 'Approve and use it').click(); await page.waitForTimeout(1500); await page.screenshot({ path: `${DIR}again-${id}-course.png` }); }
  say(`## ${name}`);
  for (let i = 0; i < 3; i++) {
    await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(500);
    const next = sql(`select b.name from class_sessions s join batches b on b.id=s.batch_id where ${mine(email)} and s.starts_at>now() order by s.starts_at limit 1`)[0];
    await page.getByRole('button', { name: /open plan/i }).first().click(); await page.getByTestId('v6-plan').waitFor(); await page.waitForTimeout(900);
    const words = (await page.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | '); say(`class ${i + 1} (${next}): ${words.slice(0, 210)}`);
    await page.screenshot({ path: `${DIR}again-${id}-plan${i + 1}.png` }); if (i < 2) taught(email);
  }
  await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(800); say(`Today after two taught classes: ${(await page.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(0, 600)}`);
  await page.screenshot({ path: `${DIR}again-${id}-today.png` });
  // Without a connection: a course file already read this visit must still answer.
  await context.setOffline(true); await b(page, /Try this today/).first().click().catch(() => undefined); await page.waitForTimeout(1500); say(`offline, Try this today: ${(await page.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(0, 260)}`); await page.screenshot({ path: `${DIR}again-${id}-offline.png` });
});
test('again offline', async ({ page, context }) => {
  await onboard(page, { email: `cnt-off-${Date.now().toString(36)}@example.test`, name: 'Ananya Rao', gender: 'Female' });
  const read = async (n: string) => { say(`offline check, ${n}: ${(await page.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(0, 260)}`); await page.screenshot({ path: `${DIR}again-off-${n}.png` }); };
  const open = async () => { await b(page, /Try this today/).first().click(); await page.waitForTimeout(700); };
  await open(); await read('online'); await b(page, 'Back').or(page.getByText('‹')).first().click(); await page.getByTestId('v6-today').waitFor();
  await context.setOffline(true); await open(); await page.waitForTimeout(14000); await read('off-after-15s');
});
