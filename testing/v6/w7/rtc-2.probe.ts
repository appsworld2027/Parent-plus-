// Lane RTC: QA-DEF-13306. The owner takes a child out of a class, undoes it, moves one, pauses one; two taps; the only child of a class; without a connection.
import { test, type Page } from '@playwright/test';
import { b, signIn, sql } from './real';
import { buttons, child, enrol, home, phone, st, steps, tab } from './rtc';
const v = st(), ac = v.ac;
const door = async (p: Page, n: string) => { await child(p, n); await b(p, /Pause, move or leave/).click(); await p.getByTestId('v6-enrolment').waitFor(); await p.waitForTimeout(900); };
const fees = () => sql(`select i.student_name,i.amount_paise,coalesce(sum(p.amount_paise),0),i.voided_at is null from fee_invoices i left join fee_payments p on p.invoice_id=i.id where i.academy_id='${ac}' group by i.id order by 1`).map(x => x.replace(/\t/g, ' ')).join(' ; ');
const att = () => sql(`select s.name,count(*) from attendance a join students s on s.id=a.student_id where a.academy_id='${ac}' group by 1 order by 1`).map(x => x.replace(/\t/g, ' ')).join(' ; ');
test('leave, undo, move', async ({ browser }) => {
  test.setTimeout(240_000); const p = await phone(browser), s = steps(p, 'mv', 700); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1000); console.log('BEFORE', att(), '|', fees());
  await s('kabir', () => door(p, 'Kabir')); console.log(await buttons(p));
  await s('leave-form', () => b(p, 'Leave Beginners').click(), 400); await s('leave-empty', () => b(p, 'Confirm leaving Beginners').click(), 400);
  const date = p.getByLabel(/Last class date in Beginners/); await date.fill('2026-12-21'); await s('leave-before-attendance', () => b(p, 'Confirm leaving Beginners').click(), 1000); console.log('DB', enrol(ac, 'Kabir'));
  await date.fill('2026-12-24'); await s('leave-today', () => b(p, 'Confirm leaving Beginners').click(), 1500); console.log('DB', enrol(ac, 'Kabir'), '|', att(), '|', fees());
  await s('undo', () => b(p, 'Undo leaving Beginners').click(), 1500); console.log('DB', enrol(ac, 'Kabir'));
  await b(p, 'Leave Beginners').click(); await date.fill('2026-12-23'); await s('leave-yesterday', () => b(p, 'Confirm leaving Beginners').click(), 1500); console.log('DB', enrol(ac, 'Kabir'));
  await s('kabir-after', () => b(p, 'Back').first().click(), 1500); await s('putback', () => b(p, 'Add to a class').click(), 600); await s('putback-done', () => p.getByTestId('v6-sheet').getByText('Beginners', { exact: true }).click(), 1500); console.log('DB', enrol(ac, 'Kabir'));
  await s('putback-other', async () => { if (!await p.getByTestId('v6-sheet').count()) await b(p, 'Add to a class').click(); await p.getByTestId('v6-sheet').getByText('Advanced', { exact: true }).click(); }, 1500); console.log('DB', enrol(ac, 'Kabir'));
  await home(p); await s('zoya', () => door(p, 'Zoya')); await s('move-form', () => b(p, 'Transfer Beginners').click(), 500); await s('moved', () => b(p, 'Transfer to Advanced').click(), 2000); console.log('DB', enrol(ac, 'Zoya'), '|', att(), '|', fees()); console.log(await buttons(p));
  await s('zoya-back', () => b(p, 'Back').first().click(), 1300);
});
test('pause, twice, only child, offline', async ({ browser }) => {
  test.setTimeout(240_000); const p = await phone(browser), s = steps(p, 'pz', 600); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1000);
  await s('mira', () => door(p, 'Mira S')); await b(p, 'Pause Beginners').click(); await s('form', undefined, 400); await s('paused', () => b(p, 'Confirm pause in Beginners').click(), 1800); console.log('DB', enrol(ac, 'Mira S')); console.log(await buttons(p));
  await home(p); await s('mira-again', () => door(p, 'Mira S'));
  await home(p); await door(p, 'Dev'); await b(p, 'Pause Beginners').click(); await s('twice', () => b(p, 'Confirm pause in Beginners').dblclick(), 1800); console.log('DB', enrol(ac, 'Dev')); await s('resume-twice', () => b(p, 'Resume Beginners').dblclick(), 1800); console.log('DB', enrol(ac, 'Dev'));
  await b(p, 'Transfer Beginners').click(); await s('move-twice', () => b(p, 'Transfer to Advanced').dblclick(), 2200); console.log('DB', enrol(ac, 'Dev'));
  sql(`insert into enrolments(academy_id,student_id,batch_id,starts_on) select '${ac}',s.id,b.id,'2026-12-10' from students s, batches b where s.academy_id='${ac}' and s.name='Ira' and b.academy_id='${ac}' and b.name='Weekend Club'`);
  await home(p); await s('ira', () => door(p, 'Ira')); await b(p, 'Leave Weekend Club').click(); await p.getByLabel(/Last class date in Weekend Club/).fill('2026-12-23'); await s('ira-left', () => b(p, 'Confirm leaving Weekend Club').click(), 1500); console.log('DB', enrol(ac, 'Ira'));
  await home(p); await s('classes', () => tab(p, 'Classes'), 1200);
  await home(p); await door(p, 'Om'); await b(p, 'Leave Beginners').click(); await p.getByLabel(/Last class date/).fill('2026-12-24'); await p.context().setOffline(true); await s('off', () => b(p, 'Confirm leaving Beginners').click(), 2500); console.log('DB', enrol(ac, 'Om')); await p.context().setOffline(false); await s('on', () => b(p, 'Confirm leaving Beginners').click(), 2500); console.log('DB', enrol(ac, 'Om'));
});
