// Lane RTL: QA-DEF-13306, 13497, 13498 on the real stack: doors from Student, leave and come back, move and back, pause, two phones on one safety card.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
import { buttons, child, enrol, home, phone, steps, tab, text } from './rtc';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtl/main.json', 'utf8')), ac = v.ac;
const st2 = (p: Page, n: string) => { const s = steps(p, '../rtl/' + n, 520); return s; };
const door = async (p: Page, n: string) => { await home(p); await child(p, n); await b(p, /Pause, move or leave/).click(); await p.getByTestId('v6-enrolment').waitFor(); await p.waitForTimeout(900); };
const att = (n: string) => sql(`select count(*) from attendance a join students s on s.id=a.student_id where a.academy_id='${ac}' and s.name='${n}'`)[0] + ' marks, fees ' + sql(`select count(*)||' invoice '||coalesce(sum((select sum(amount_paise) from fee_payments where invoice_id=i.id)),0)||' paid' from fee_invoices i where i.academy_id='${ac}' and i.student_name='${n}'`)[0];
const db = (n: string) => console.log('   DB', n, enrol(ac, n), '|', att(n));
const day = (d: number) => new Date(Date.now() + 19800_000 + d * 864e5).toISOString().slice(0, 10);
test('leave, back, move, pause', async ({ browser }) => { test.setTimeout(280_000); const p = await phone(browser), s = st2(p, 'bk'); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1200);
  await s('kabir', () => child(p, 'Kabir')); console.log(await buttons(p)); db('Kabir Das');
  await door(p, 'Kabir'); await b(p, 'Leave Beginners').click(); await p.getByLabel(/Last class date in Beginners/).fill(day(-1)); await s('left', () => b(p, 'Confirm leaving Beginners').click(), 1600); db('Kabir Das');
  await home(p); await s('kabir-out', () => child(p, 'Kabir')); await s('sheet', () => b(p, 'Add to a class').click(), 600); await s('back', () => p.getByTestId('v6-sheet').getByText('Beginners', { exact: true }).click(), 1800); db('Kabir Das');
  await door(p, 'Kabir'); await s('back-enrolment'); await home(p); await s('today'); await s('attendance', () => b(p, /Mark attendance/).first().click(), 1500);
  // second time round
  await door(p, 'Kabir'); await b(p, 'Leave Beginners').click(); await p.getByLabel(/Last class date in Beginners/).fill(day(-1)); await s('left-again', () => b(p, 'Confirm leaving Beginners').click(), 1600); db('Kabir Das');
  // Zoya moves and moves back
  await door(p, 'Zoya'); await b(p, 'Transfer Beginners').click(); await s('moved', () => b(p, 'Transfer to Advanced').click(), 2000); db('Zoya Ali'); await b(p, 'Transfer Advanced').first().click(); await s('move-back-form', undefined, 500); if (await b(p, 'Transfer to Beginners').count()) await s('moved-back', () => b(p, 'Transfer to Beginners').click(), 2000); db('Zoya Ali');
  // the day passes, then the move back
  sql(`update enrolments e set ends_on='${day(-1)}' from students s where s.id=e.student_id and s.name='Zoya Ali' and e.academy_id='${ac}' and e.batch_id='${v.b}'`); sql(`update enrolments e set starts_on='${day(-2)}' from students s where s.id=e.student_id and s.name='Zoya Ali' and e.academy_id='${ac}' and e.batch_id='${v.a}' and ends_on is null`); db('Zoya Ali');
  await door(p, 'Zoya'); if (await b(p, 'Transfer Advanced').count()) { await b(p, 'Transfer Advanced').click(); await s('later-form', undefined, 400); if (await b(p, 'Transfer to Beginners').count()) await s('later-back', () => b(p, 'Transfer to Beginners').click(), 2000); } db('Zoya Ali');
  // pause
  await door(p, 'Dev'); await b(p, 'Pause Beginners').click(); await s('pause-form', undefined, 300); await s('paused', () => b(p, 'Confirm pause in Beginners').click(), 1800); db('Dev Nair');
  await home(p); await s('today-paused'); await s('students-paused', () => tab(p, 'Students'), 1200); await s('dev', () => child(p, 'Dev')); await s('dev-fb', () => b(p, /Share feedback/).click(), 800); await home(p); await s('att-paused', () => b(p, /Mark attendance/).first().click(), 1500); await home(p); await s('fb-paused', () => tab(p, 'Feedback'), 1200); console.log(await buttons(p)); });
test('safety card, two phones, families', async ({ browser }) => { test.setTimeout(200_000); const A = await phone(browser), B = await phone(browser), s = st2(A, 'sa'), t = st2(B, 'sb'); const card = () => console.log('   DB card', sql(`select emergency_contact,pickup from student_safety_cards where student_id='${v.kids['Mira Sen']}'`));
  for (const p of [A, B]) { await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); await child(p, 'Mira'); }
  await s('empty', () => b(A, /Safety card/).click(), 1200); const f = (p: Page, i: number) => p.getByTestId('v6-safety-card').getByRole('textbox').nth(i), save = (p: Page) => b(p, /Save/).last();
  await f(A, 0).fill('Aunt Test 90000 00001'); await f(A, 1).fill('Only the aunt'); await s('first', () => save(A).click(), 1300); card();
  await t('open', () => b(B, /Safety card/).click(), 1200); console.log('B sees', await f(B, 0).inputValue(), '|', await f(B, 1).inputValue());
  await f(A, 0).fill('NEW number 90000 00002'); await s('a-saved', () => save(A).click(), 1300); card(); await f(B, 1).fill('Aunt or uncle'); await t('b-saved', () => save(B).click(), 1700); card(); console.log(await buttons(B));
  await t('chosen', async () => { await b(B, /Who may pick up: use what I typed/).click(); }, 400); await t('b-again', () => save(B).click(), 1500); card();
  // both change the same field at the same moment
  await A.reload(); await A.waitForTimeout(1500); if (!await A.getByTestId('v6-safety-card').count()) { await home(A); await child(A, 'Mira'); await b(A, /Safety card/).click(); await A.waitForTimeout(1200); } await f(A, 1).fill('Pick A'); await f(B, 1).fill('Pick B'); await Promise.all([save(A).click(), save(B).click()]); await A.waitForTimeout(1700); await s('cross'); console.log('same moment A:', (await text(A)).slice(-330)); console.log('same moment B:', (await text(B)).slice(-330)); card(); await t('cross');
  await home(A); await child(A, 'Mira'); await s('families', () => b(A, /Families connected/).click(), 1500); await s('family', () => b(A, /Open Mira|Mira Sen/).first().click(), 1200); console.log(await buttons(A)); });
