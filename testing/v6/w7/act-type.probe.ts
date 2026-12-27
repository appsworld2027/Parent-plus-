// Lane ACT: typed words after another tab and after a reload; marks after Back.
import { test } from '@playwright/test';
import { DIR, home, state, visit, walk } from './act';
import { b, sql } from './real';
test('typed words', async ({ browser }) => {
  const page = await visit(browser, 'main'); await home(page); const f = () => page.getByLabel('Write feedback').inputValue({ timeout: 1500 }).catch(() => 'gone');
  await walk(page, ['tab:Feedback', '⌨', '@Write feedback:A few careful words', 'tab:Today', 'tab:Feedback']); console.log('after another tab:', await f()); await page.reload(); await page.getByTestId('v6-today').waitFor(); await walk(page, ['tab:Feedback', '⌨']); console.log('after a reload:', JSON.stringify(await f()));
  sql("update class_sessions set starts_at=date_trunc('minute',now())-interval '10 min', ends_at=date_trunc('minute',now())+interval '50 min' where id=(select s.id from class_sessions s join batches x on x.id=s.batch_id join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='act-main@example.test' and x.name='Beginners' and s.starts_at>now() order by s.starts_at limit 1)");
  await home(page); await page.waitForTimeout(600); await walk(page, ['✓ Mark attendance']); for (const x of await b(page, 'Present').all()) await x.click(); await page.waitForTimeout(300); await page.screenshot({ path: `${DIR}t-marks.png` }); await walk(page, ['=Back']); await page.waitForTimeout(500); console.log('Today:', (await state(page)).words.match(/\d of \d marked present/)?.[0]);
  await walk(page, ['tab:Classes', 'Open Beginners']); await page.waitForTimeout(500); console.log('Class:', (await state(page)).words.match(/\d of \d marked/)?.[0]); await page.screenshot({ path: `${DIR}t-class.png` });
  console.log('saved rows:', sql("select count(*) from attendance t join academies a on a.id=t.academy_id join auth.users u on u.id=a.owner_id where u.email='act-main@example.test'")[0]);
});
