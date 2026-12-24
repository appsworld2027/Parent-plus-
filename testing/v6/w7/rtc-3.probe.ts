// Lane RTC: QA-DEF-13306. What Attendance, Feedback, Students, Fees and the connected parent's app show after a pause, a move and a leaving.
import { test, type Page } from '@playwright/test';
import { b, PASS, signIn, sql } from './real';
import { at } from './rta-kit';
import { buttons, child, enrol, home, menu, phone, st, steps, tab } from './rtc';
const v = st(), ac = v.ac;
const door = async (p: Page, n: string) => { await child(p, n); await b(p, /Pause, move or leave/).click(); await p.getByTestId('v6-enrolment').waitFor(); await p.waitForTimeout(900); };
const parentIn = async (p: Page) => { await p.goto('/'); await p.waitForTimeout(1200); if (await b(p, 'I already have an account').count()) await b(p, 'I already have an account').click(); await p.getByLabel('Email', { exact: true }).fill(v.parent); await p.getByLabel('Password', { exact: true }).fill(PASS); await b(p, 'Sign in').click(); await p.waitForTimeout(3500); };
test('screens after', async ({ browser }) => {
  test.setTimeout(280_000); const p = await phone(browser), q = await phone(browser), s = steps(p, 'af', 750), t = steps(q, 'pa', 1100); sql(`update class_sessions set status='cancelled' where academy_id='${ac}' and starts_at>now() and starts_at<now()+interval '20 hours'`); console.log('live', at(ac, 'Beginners', 10));
  await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await s('today', undefined, 1800);
  await parentIn(q); await t('paused');
  await s('students', () => tab(p, 'Students'), 1200); await tab(p, 'Classes'); await p.waitForTimeout(900); await s('class', () => b(p, /^Open Beginners/).first().click(), 1200); await s('attendance', () => b(p, /^Attendance/).first().click(), 1500); console.log((await buttons(p)).slice(0, 600));
  await s('marked', async () => { await b(p, /all present/i).first().click(); await b(p, /^Done|^Save/).first().click(); }, 1800); console.log('ATT today', sql(`select s.name,x.status from attendance x join students s on s.id=x.student_id join class_sessions c on c.id=x.session_id where x.academy_id='${ac}' and c.starts_at>now()-interval '1 hour' order by 1`));
  await home(p); await s('feedback', () => tab(p, 'Feedback'), 1200); console.log((await buttons(p)).slice(0, 500));
  await home(p); await s('fees', () => menu(p, /^💳|Fees/), 2000); console.log((await buttons(p)).slice(0, 500)); await p.screenshot({ path: '/tmp/claude-0/s/088294314898/scratchpad/shots/rtc/af-fees-full.png', fullPage: true });
  await home(p); await door(p, 'Mira S'); await s('resumed', () => b(p, 'Resume Beginners').click(), 1800); console.log('DB', enrol(ac, 'Mira S'));
  await s('mira', () => b(p, 'Back').first().click(), 1200); await s('share', () => b(p, /Share feedback for Mira/).click(), 1500); console.log((await buttons(p)).slice(0, 700));
  await s('preview', async () => { await b(p, /^Focus|^Line|^Colou?r/).first().click(); await b(p, 'Strong').click(); await b(p, 'Preview message').click(); }, 1500); await s('sent', () => b(p, /Approve/).first().click(), 2500);
  await q.reload(); await t('update', undefined, 3500);
});
