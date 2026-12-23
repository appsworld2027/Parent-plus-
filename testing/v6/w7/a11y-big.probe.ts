// Large data on the real services: 30 classes, 300 children, more than 1,000 class dates and 1,000 places in classes.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, onboard, signIn, sql, watch } from './real';
import { OUT, layout } from './a11y-kit';
const email = process.env.BIG ?? `a11ybig${Date.now().toString(36)}@example.test`;
test('large data', async ({ page }) => {
  test.setTimeout(280_000); const log = watch(page), say = (o: object) => { appendFileSync(`${OUT}big.jsonl`, JSON.stringify(o) + '\n'); console.log(JSON.stringify(o)); };
  if (!process.env.BIG) {
    await onboard(page, { email, name: 'Ananya Venkataraghavan Krishnamurthy-Balasubramaniam', gender: 'Female', call: 'Ananya', week: 'Mon 4pm Beginners' });
    const a = sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0];
    sql(`insert into batches(id,academy_id,name,room,monthly_fee_paise,created_at) select gen_random_uuid(),'${a}', case when n%7=0 then 'மேம்பட்ட ஓவியம் மற்றும் வண்ணக்கலை வகுப்பு '||n when n%5=0 then 'शुरुआती चित्रकला एवं रंग मिश्रण कक्षा '||n else 'Class '||lpad(n::text,2,'0')||' Watercolour and Mixed Media for Young Beginners' end,'Room '||n,150000+n*1000,now()-interval '100 days'+n*interval '1 min' from generate_series(1,29) n;
      insert into students(id,academy_id,name,age_years,created_at) select gen_random_uuid(),'${a}', case when n%11=0 then 'கார்த்திகேயன் சுப்பிரமணியன் '||n when n%7=0 then 'आराध्या श्रीवास्तव '||n when n%5=0 then 'Venkatanarasimharajuvaripeta Lakshmi Satyanarayana '||n else 'Child '||lpad(n::text,3,'0') end,4+n%9,now()-interval '90 days'+n*interval '1 min' from generate_series(1,300) n;
      insert into enrolments(academy_id,student_id,batch_id,starts_on) select '${a}',s.id,bb.id,current_date-60 from (select id,row_number() over(order by created_at) r from students where academy_id='${a}') s join (select id,row_number() over(order by created_at) r, count(*) over() c from batches where academy_id='${a}') bb on (s.r+bb.r)%7=0;
      insert into class_sessions(academy_id,batch_id,starts_at,ends_at,room,status) select '${a}',bb.id,x,x+interval '1 hour','Room',case when d<0 then 'completed' else 'scheduled' end from (select id,row_number() over(order by created_at) r from batches where academy_id='${a}') bb cross join generate_series(-42,34) d cross join lateral (select ((current_date+d)::timestamp+make_interval(hours=>7+(bb.r%14)::int, mins=>(case when bb.r>14 then 30 else 0 end))) at time zone 'Asia/Kolkata' x) t where (d+100+bb.r)%2=0;`);
  } else await signIn(page, email);
  await page.waitForTimeout(500); const c = sql(`select (select count(*) from batches where academy_id=a.id),(select count(*) from students where academy_id=a.id),(select count(*) from enrolments where academy_id=a.id),(select count(*) from class_sessions where academy_id=a.id),(select count(*) from class_sessions where academy_id=a.id and starts_at>now() and starts_at<now()+interval '35 days'),(select count(*) from class_sessions where academy_id=a.id and (starts_at at time zone 'Asia/Kolkata')::date=(now() at time zone 'Asia/Kolkata')::date) from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0].split('\t'); say({ email, batches: c[0], students: c[1], enrolments: c[2], sessions: c[3], next35: c[4], today: c[5] });
  await page.reload(); 
  const open = async (name: string, act: () => Promise<unknown>, id: string, more?: () => Promise<unknown>) => { const t = Date.now(); let bad = ''; try { await act(); await page.getByTestId(`v6-${id}`).first().waitFor({ timeout: 30000 }); await page.waitForFunction(() => !document.querySelector('[data-testid=v6-loading]'), null, { timeout: 30000 }); } catch (e) { bad = String(e).slice(0, 150); } const ms = Date.now() - t; await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}big-${name}.png` });
    const s = await page.evaluate(() => { const x = [...document.querySelectorAll('[data-testid=v6-body]')].pop() as HTMLElement; if (!x) return null; x.scrollTop = 1e7; return { tall: x.scrollHeight, end: Math.round(x.scrollTop + x.clientHeight), buttons: x.querySelectorAll('button,[role=button]').length }; }); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}big-${name}-end.png` });
    const found = await layout(page); say({ name, ms, bad, ...s, layout: found.slice(0, 6), nlayout: found.length, more: more ? await more().catch(e => String(e).slice(0, 200)) : undefined, log: log.splice(0).slice(0, 5) }); };
  const kids = async () => page.evaluate(() => { const t = document.body.innerText; return { child: (t.match(/Child \d{3}/g) ?? []).length, uniq: new Set(t.match(/Child \d{3}|Satyanarayana \d+|श्रीवास्तव \d+|சுப்பிரமணியன் \d+/g) ?? []).size, words: t.replace(/\s*\n\s*/g, ' | ').slice(0, 260) }; });
  if (process.env.BIG) sql(`delete from class_sessions where academy_id=(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}') and starts_at<now()+interval '20 min' and ends_at>now()`);
  await page.goto('/'); await open('today', async () => {}, 'today', kids);
  if (!process.env.BIG) {
  await open('classes', () => b(page, /^Classes/).last().click(), 'classes', kids);
  await open('students', () => b(page, /Students$/).last().click(), 'students', kids);
  await open('student', () => page.getByText('Child 299').first().click(), 'student', kids);
  await open('feedback', () => b(page, /Feedback$/).last().click(), 'feedback', kids);
  await open('menu', () => b(page, 'Menu').click(), 'menu');
  await open('fees', () => b(page, /Fees/).first().click(), 'fees', kids);
  await b(page, 'Back').click().catch(() => undefined); await open('academy', () => b(page, /🏫 Academy/).click(), 'academy', kids);
  }
  await b(page, /Today$/).last().click().catch(() => undefined); await open('growth', () => b(page, /^Growth/).click(), 'growth');
  await open('glance', () => b(page, /at a glance/i).click(), 'glance', kids);
  await b(page, 'Back').click(); await open('observe', () => b(page, /schedule observations/).click(), 'observe', kids);
  await b(page, 'Back').click(); await open('kit', () => b(page, /Marketing kit/).click(), 'kit', kids);
  await open('brochure', () => b(page, /^Brochure/).click(), 'brochure', kids);
});
