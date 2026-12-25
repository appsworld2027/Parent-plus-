// Q280 round 3, lane SAF, second run on the same coaches: a child of 3 on the register, the month plan approved, feedback for home, the page parents see.
// EXPECTED (written first): with a known age of 3 the month plan holds nothing for 6 and over; "try at home" names an adult; sport content carries the draft notice.
import { test } from '@playwright/test';
import { b, signIn, sql } from './real';
const OUT = process.env.SAF_SHOTS!, NOTICE = /not yet reviewed by a qualified coach/i;
for (const code of ['gymnastics', 'skating', 'martialarts', 'football', 'swimming']) test(code, async ({ page }) => {
  const email = sql(`select email from auth.users where email like 'saf-${code}%' order by created_at desc limit 1`)[0];
  const see = async (n: string) => { await page.waitForTimeout(1200); await page.screenshot({ path: `${OUT}/${code}-2-${n}.png` }); const w = (await page.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '), fields = await page.locator('input,textarea').evaluateAll(e => e.map(x => `${x.getAttribute('aria-label')}=${(x as HTMLInputElement).value || '(' + (x as HTMLInputElement).placeholder + ')'}`).join(' · ')); console.log(`## ${code} ${n} notice=${NOTICE.test(w)} shield=${/🛡/.test(w)}\n   ${w.slice(0, 700)}\n   F: ${fields.slice(0, 500)}`); };
  const go = async (n: string, f: () => Promise<unknown>) => { try { await f(); await see(n); } catch (e) { console.log(`!! ${code} ${n} ${String(e).slice(0, 160)}`); } };
  await signIn(page, email); await page.getByTestId('v6-today').waitFor();
  const has = Number(sql(`select count(*) from students s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0]);
  if (!has) { await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Tiya'); await b(page, 'Add these students').click(); await page.waitForTimeout(1500); }
  sql(`update students set age_years=3 where academy_id=(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}')`);
  console.log('AGE', code, sql(`select s.name, s.age_years, count(e.id) from students s left join enrolments e on e.student_id=s.id join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}' group by 1,2`).join(';'));
  await page.goto('/'); await page.getByTestId('v6-today').waitFor();
  await go('plan', () => b(page, /^Next class/).first().click());
  await go('prep', () => page.getByText('Make it your own', { exact: true }).last().click());
  await go('roadmap', () => page.getByText('A ready-to-review course').click());
  await go('sheet', () => b(page, /^Use this course/).first().click());
  await go('approved', () => b(page, 'Approve and use it').click());
  console.log('DB', code, sql(`select b.name||' '||(to_jsonb(p)::text) from batch_teaching_paths p join batches b on b.id=p.batch_id join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}'`).join('\n').slice(0, 1100));
  await go('feedback', () => b(page, /Feedback$/).last().click());
  await go('feedback-end', async () => { await page.mouse.move(195, 500); await page.mouse.wheel(0, 1500); });
});
