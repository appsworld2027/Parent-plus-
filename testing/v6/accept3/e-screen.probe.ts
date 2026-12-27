// P303, retest of QA-DEF-14402 and 14404 on the screen: new coach, Text, Your week, Confirm, then the classes in the database. Also what the screen says when nothing is read.
import { test } from '@playwright/test'; import { b, check, PASS, phone, shot, sql, words } from './kit';
const CASES: [string, string, string[] | null][] = [
  ['and', 'I teach beginners on Monday and Wednesday at 4 pm and advanced on Saturday at 10 am', ['Advanced|Sat|10:00', 'Beginners|Mon|16:00', 'Beginners|Wed|16:00']],
  ['batch', 'Mon 4pm Batch A, Tue 4pm Batch B', ['Batch A|Mon|16:00', 'Batch B|Tue|16:00']],
  ['hinglish', 'Somvar shaam 5 baje yoga aur Shanivar subah 9 baje dance', ['Dance|Sat|09:00', 'Yoga|Mon|17:00']],
  ['hindi', 'मंगलवार शाम 6 बजे कथक', null], ['except', 'Dance every day at 6 pm except Sunday', []],
];
for (const [n, text, want] of CASES) test(`week ${n}`, async ({ browser }) => {
  const p = await phone(browser), mail = `q303-e${n}-${Date.now()}@example.test`; await p.goto('/'); await b(p, /Get started/).click(); await p.getByLabel('Email', { exact: true }).fill(mail); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click();
  await p.getByTestId('v6-profile').waitFor({ timeout: 20000 }); await p.getByLabel('Name', { exact: true }).fill('Tara Sen'); await p.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await b(p, 'Continue').click(); await p.getByTestId('v6-academy').waitFor(); await b(p, 'Continue').click(); await p.getByTestId('v6-b_schedule').waitFor({ timeout: 20000 });
  await b(p, '⌨ Text').click(); await p.getByLabel('Your schedule', { exact: true }).fill(text); await b(p, 'Read my schedule').click(); await p.waitForTimeout(900); await shot(p, `week-${n}`); const w = await words(p);
  if (!want) { check(`14402 ${n}: the screen says that nothing was read`, /couldn’t read/.test(w), w); return; } check(`14402 ${n}: review`, true, w); if (!want.length) return;
  await b(p, 'Confirm my week').click(); await b(p, /profile is ready/).click({ timeout: 25000 });
  const got = sql(`select distinct b.name||'|'||to_char(s.starts_at at time zone 'Asia/Kolkata','Dy')||'|'||to_char(s.starts_at at time zone 'Asia/Kolkata','HH24:MI') from class_sessions s join batches b on b.id=s.batch_id join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${mail}' order by 1`); check(`14402 ${n}: saved so`, got.join() === want.join(), got); });
