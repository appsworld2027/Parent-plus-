// Lane RTB: the course screen for a coach who does not own the academy; a drawing page: the coach's preview beside what the parent gets.
import { test } from '@playwright/test';
import { b, signIn, sql } from './real';
import { academyOf, buttons, menu, phone, S, st, steps } from './rtb';
import { publishPage } from './real';
const v = st(), ac = academyOf(v.owner);
test('course', async ({ browser }) => {
  test.setTimeout(120_000); sql(`update class_sessions set starts_at=starts_at-interval '2 hours', ends_at=ends_at-interval '2 hours' where academy_id='${ac}' and starts_at<now() and ends_at>now()`);
  const p = await phone(browser), s = steps(p, 'cr', 420); await signIn(p, v.arjun); await p.getByTestId('v6-today').waitFor(); await menu(p, /Academy/); await p.waitForTimeout(1200); await b(p, /^Open Meera/).click(); await p.waitForTimeout(1800); await s('today', undefined, 100); await s('course', () => b(p, /Pick a course/).click(), 1500); await p.mouse.move(195, 500); await p.mouse.wheel(0, 900); await s('course-low', undefined, 600); console.log(await buttons(p));
  const q = await phone(browser), w = steps(q, 'cro', 300); await signIn(q, v.owner); await q.getByTestId('v6-today').waitFor(); await q.waitForTimeout(1500); await w('course', () => b(q, /Pick a course/).click(), 1200); console.log('owner:', await buttons(q));
  await q.goto('/'); await q.getByTestId('v6-today').waitFor(); await menu(q, /Your page/); await q.waitForTimeout(1200); if (await b(q, 'Publish my page').count()) await publishPage(q); await w('page', undefined, 2500); const url = '/c/' + sql(`select c.token from coach_pages c join auth.users u on u.id=c.user_id where u.email='${v.owner}'`)[0]; const g = await phone(browser), t = steps(g, 'crg', 600); await t('guest', () => g.goto(url), 2500); void S;
});
