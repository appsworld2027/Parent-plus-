// What the coach can do after an answer was lost: cancel a class, attendance, and the claim "sync later".
import { appendFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { b, classNow, onboard, sql } from './real';
import { OUT } from './a11y-kit';
const say = (o: object) => { appendFileSync(`${OUT}lost.jsonl`, JSON.stringify(o) + '\n'); console.log(JSON.stringify(o).slice(0, 900)); };
const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(new Date())), t = `${h % 12 || 12}${h >= 12 ? 'pm' : 'am'}`;
const words = (p: Page) => p.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 620)), tab = (p: Page, n: string) => b(p, new RegExp(`${n}$`)).last().click();
async function coach(page: Page, k: string, min: number) { const email = `a11ylost${k}${Date.now().toString(36)}@example.test`; await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', week: `Mon Tue Wed Thu Fri Sat Sun ${t} Beginners` });
  const a = sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0]; sql(`with s as (insert into students(academy_id,name) select '${a}',x from unnest(array['Aarav','Mira S']) x returning id) insert into enrolments(academy_id,student_id,batch_id,starts_on) select '${a}',s.id,b.id,current_date-20 from s, batches b where b.academy_id='${a}'`); classNow(email, min); await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(600); return a; }
const lose = async (page: Page, rpc: RegExp) => { let used = false; await page.route(rpc, async r => { if (used || r.request().method() === 'OPTIONS') return r.continue(); used = true; await r.fetch(); await r.abort('connectionreset'); }); };
test('cancel, answer lost', async ({ page }) => {
  const a = await coach(page, 'cancel', -45), told = () => sql(`select count(*) from batch_announcements x join batches b on b.id=x.batch_id where b.academy_id='${a}'`)[0];
  await tab(page, 'Classes'); await b(page, /, Beginners,/).first().click(); await b(page, /Cancel the class/).first().click(); const s = page.getByTestId('v6-sheet'); await s.getByRole('textbox').first().fill('Rain'); await lose(page, /rpc\/cancel_class/); await s.getByRole('button').first().click(); await page.waitForTimeout(1500);
  await s.getByRole('button').first().click(); await page.waitForTimeout(1500); say({ step: 'cancel tapped again', told: told(), db: sql(`select status from class_sessions where academy_id='${a}' and status='cancelled'`), w: (await words(page)).slice(-330) });
  await b(page, 'Not now').click(); await page.waitForTimeout(1500); say({ step: 'closed the sheet', w: await words(page) }); await page.screenshot({ path: `${OUT}lost-cancel-1.png` });
  await tab(page, 'Today'); await page.waitForTimeout(1200); await tab(page, 'Classes'); await page.waitForTimeout(1500); await b(page, /, Beginners,/).first().click().catch(() => undefined); await page.waitForTimeout(500); say({ step: 'opened Classes again', told: told(), w: await words(page) }); await page.screenshot({ path: `${OUT}lost-cancel-2.png` });
});
test('attendance, answer lost, Done again and again', async ({ page }) => {
  const a = await coach(page, 'att', 10); await tab(page, 'Classes'); await b(page, /^Open Beginners/).first().click(); await page.getByText('Attendance', { exact: true }).click(); await b(page, 'Present').first().waitFor(); for (const x of await b(page, 'Present').all()) await x.click();
  await lose(page, /rpc\/save_class_attendance/); await b(page, 'Done').click(); await page.waitForTimeout(3500);
  for (let i = 0; i < 3; i++) { await b(page, 'Done').click(); await page.waitForTimeout(700); say({ step: `Done again ${i + 1}`, saved: sql(`select count(*) from attendance where academy_id='${a}'`)[0], w: (await words(page)).slice(-140) }); await page.screenshot({ path: `${OUT}lost-att-${i}.png` }); await page.waitForTimeout(2500); }
  await b(page, 'Back').click(); await page.waitForTimeout(1500); say({ step: 'went back', w: await words(page) }); await page.getByText('Attendance', { exact: true }).click(); await page.waitForTimeout(1500); await b(page, 'Done').click(); await page.waitForTimeout(1000); say({ step: 'opened again, Done', w: (await words(page)).slice(0, 300) });
});
test('offline says changes sync later: what is kept', async ({ page, context }) => {
  const a = await coach(page, 'sync', 10); await tab(page, 'Students'); await b(page, /^(\+ )?Add students$/).click(); await context.setOffline(true); await page.getByLabel('Student names').fill('Late One'); await b(page, 'Add these students').click(); await page.waitForTimeout(1500); say({ step: 'add offline', w: await words(page) }); await page.screenshot({ path: `${OUT}sync-1.png` });
  await context.setOffline(false); await page.waitForTimeout(9000); say({ step: '9 s after the connection is back', saved: sql(`select count(*) from students where academy_id='${a}' and name='Late One'`)[0], w: (await words(page)).slice(0, 300) });
  await page.reload(); await page.waitForTimeout(3000); say({ step: 'after a reload', saved: sql(`select count(*) from students where academy_id='${a}' and name='Late One'`)[0] });
  // attendance kept on the phone
  await tab(page, 'Classes'); await b(page, /^Open Beginners/).first().click(); await page.getByText('Attendance', { exact: true }).click(); await b(page, 'Present').first().waitFor(); await context.setOffline(true); for (const x of await b(page, 'Present').all()) await x.click(); await b(page, 'Done').click(); await page.waitForTimeout(800); say({ step: 'attendance offline', w: (await words(page)).slice(0, 420) });
  await context.setOffline(false); await page.waitForTimeout(12000); say({ step: 'attendance 12 s after the connection is back', saved: sql(`select count(*) from attendance where academy_id='${a}'`)[0], w: (await words(page)).slice(0, 300) });
  await page.getByText('Attendance', { exact: true }).click(); await page.waitForTimeout(1500); const on = await page.locator('[aria-pressed=true]').count(); await b(page, 'Done').click(); await page.waitForTimeout(1500); say({ step: 'opened again, Done', on, saved: sql(`select count(*) from attendance where academy_id='${a}'`)[0] });
});
