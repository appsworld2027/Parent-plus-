// Lane RTC: second runs of what failed: two phones on one safety card; a child who left cannot come back; a paused child on Today and in Feedback.
import { test, type Page } from '@playwright/test';
import { b, signIn, sql } from './real';
import { child, enrol, home, one, phone, st, steps, tab } from './rtc';
const v = st(), ac = v.ac, kid = one(`select id from students where academy_id='${ac}' and name='Ira'`), card = () => sql(`select emergency_contact,pickup from student_safety_cards where student_id='${kid}'`).join('|').replace(/\t/g, ' / ');
const swap = async (p: Page) => p.route(/_expo\/static\/js\/web\/index-.*\.js/, async r => { const x = await r.fetch(), t = await x.text(); await r.fulfill({ response: x, body: t.replace("'families'===se)return(0,S.jsx)(b.Families,{onBack:ce})", "'families'===se)return(0,S.jsx)(b.SafetyNote,{student:le.id,name:le.name,onBack:ce})") }); });
test('two phones, one card', async ({ browser }) => {
  test.setTimeout(150_000); const one_ = await phone(browser), two = await phone(browser), a = steps(one_, 'tw1', 330), c = steps(two, 'tw2', 330); sql(`insert into student_safety_cards(student_id,academy_id,emergency_contact,pickup,updated_by) select '${kid}','${ac}','Aunt Test 90000 00001','Only the aunt',owner_id from academies where id='${ac}' on conflict(student_id) do update set emergency_contact=excluded.emergency_contact, pickup=excluded.pickup`); console.log('START', card());
  for (const p of [one_, two]) { await swap(p); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await child(p, 'Ira'); await b(p, /Families connected/).click(); await p.getByTestId('v6-safety-card').waitFor(); await p.waitForTimeout(1200); }
  const f = (p: Page, n: number) => p.locator('[data-testid=v6-safety-card] input, [data-testid=v6-safety-card] textarea').nth(n);
  await f(one_, 0).fill('NEW number 90000 00002'); await a('saved', () => b(one_, /Save/).click(), 1200); console.log('AFTER PHONE 1', card()); await f(two, 1).fill('Only the aunt or uncle'); await c('saved', () => b(two, /Save/).click(), 1200); console.log('AFTER PHONE 2', card());
});
test('left and back, paused', async ({ browser }) => {
  test.setTimeout(150_000); const p = await phone(browser), s = steps(p, 're', 420); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900);
  sql(`update enrolments e set ends_on='2026-12-23' where academy_id='${ac}' and student_id=(select id from students where academy_id='${ac}' and name='Mira S')  and batch_id=(select id from batches where academy_id='${ac}' and name='Beginners')`); await child(p, 'Mira S'); await b(p, /Pause, move or leave/).click(); await p.waitForTimeout(1200); await s('mira-move-back', () => b(p, 'Transfer Advanced').click(), 600); console.log(enrol(ac, 'Mira S'));
  await home(p); await child(p, 'Aarav'); await b(p, /Pause, move or leave/).click(); await b(p, 'Pause Beginners').click(); await b(p, 'Confirm pause in Beginners').click(); await p.waitForTimeout(1500); await home(p); await s('today'); await tab(p, 'Feedback'); await s('feedback', undefined, 1200); await tab(p, 'Classes'); await p.waitForTimeout(800); await b(p, /^Open Beginners/).first().click(); await s('class', undefined, 1000); await s('att', () => b(p, /^Attendance/).first().click(), 1200);
});
