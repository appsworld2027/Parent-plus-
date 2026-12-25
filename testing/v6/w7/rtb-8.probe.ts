// Lane RTB: the coach without a class, again; the administrator's Today without a running class, an empty day, and every door of the menu.
import { test } from '@playwright/test';
import { b, signIn, sql } from './real';
import { academyOf, buttons, keep, makeAccount, menu, phone, st, steps, tab } from './rtb';
const v = st(), ac = academyOf(v.owner);
test('no class yet', async ({ browser }) => {
  test.setTimeout(150_000); const o = await phone(browser), p = await phone(browser), s = steps(p, 'kav', 600), mail = `rtb-tara${Date.now().toString(36)}@example.test`;
  await signIn(o, v.owner); await o.getByTestId('v6-today').waitFor(); await menu(o, /Academy/); await b(o, 'Invite a coach').click(); const link = /https?:\/\/\S+/.exec(await o.getByTestId('v6-invite-link').innerText())![0];
  await p.goto(link); await b(p, /Open my invitation/).click(); await makeAccount(p, mail); await b(p, 'Accept and verify my number').click(); await b(p, 'Looks right').click(); await p.getByLabel('Name', { exact: true }).fill('Tara Bose'); await p.getByRole('checkbox', { name: /Football/ }).click(); await b(p, 'Continue').click(); await p.getByTestId('v6-assigned').waitFor(); await b(p, 'Set up my space').click(); await s('build2', undefined, 4000);
  await s('retry', () => b(p, 'Try again').click(), 2500); await s('later', () => b(p, 'I’ll add this later').click(), 2500); if (await b(p, 'Continue to Today').count()) await s('later-today', () => b(p, 'Continue to Today').click(), 2500); console.log(await buttons(p));
  await s('reopen', () => p.goto('/'), 3500); await s('classtab', () => tab(p, 'Classes'), 1500); await s('students', () => tab(p, 'Students'), 1500); await s('feedback', () => tab(p, 'Feedback'), 1500); await s('bell', async () => { await tab(p, 'Today'); await b(p, /^Notifications/).first().click(); }, 1500); keep({ tara: mail });
});
test('administrator doors', async ({ browser }) => {
  test.setTimeout(240_000); const p = await phone(browser), s = steps(p, 'ad2', 480); sql(`update class_sessions set starts_at=starts_at-interval '2 hours', ends_at=ends_at-interval '2 hours' where academy_id='${ac}' and starts_at<now() and ends_at>now()`); sql(`delete from class_sessions where academy_id='${ac}' and status='cancelled'`);
  await signIn(p, v.admin); await p.getByTestId('v6-today').waitFor(); await s('today', undefined, 2000); console.log(await buttons(p)); await tab(p, 'Classes'); await p.waitForTimeout(800); await s('empty', () => b(p, /^Sat 26/).click()); console.log((await buttons(p)).slice(-200)); await s('actions', async () => { await b(p, /^Thu 24|^Fri 25/).last().click(); await b(p, /AM, Beginners|PM, Advanced/).last().click(); }); console.log((await buttons(p)).slice(-260));
  for (const x of ['Your page', 'Enquiries', 'Marketing kit', 'Growth', 'Fees']) { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(700); await s('m-' + x.replace(/ /g, ''), () => menu(p, new RegExp(x)), 1800); }
  await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500); await s('profile', () => b(p, 'View Your Profile').click(), 1500); await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500); if (await b(p, /^.*Add Students/).count()) await s('addtile', () => b(p, /Add Students/).click(), 1500); await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500); await s('student', async () => { await tab(p, 'Students'); await p.getByText('Aarav').first().click(); }, 1500);
});
test('invited coach idle doors', async ({ browser }) => {
  test.setTimeout(150_000); const p = await phone(browser), s = steps(p, 'nid', 480); await signIn(p, v.nehaMail); await p.getByTestId('v6-today').waitFor(); await s('today', undefined, 2000); console.log(await buttons(p));
  const home = async () => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500); };
  await s('profile', () => b(p, 'View Your Profile').click(), 1500); await home(); await s('growth', () => b(p, /^.{0,3}Growth/).first().click(), 1500); console.log(await buttons(p)); await home(); await s('course', () => b(p, /Pick a course/).click(), 1500); await s('usecourse', () => b(p, /Use this course|^Use /).first().click(), 1800); await s('usecourse2', async () => { if (await b(p, /^(Yes|Approve|Share)/).count()) await b(p, /^(Yes|Approve|Share)/).last().click(); }, 1800); await home(); await s('after-course');
});
