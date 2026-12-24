// P296: the month approved in the browser, then the same classes seen in later weeks (the approval is dated back in the disposable database, the clock stays real).
import { readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, signIn, sql, classNow } from '../real';
const DIR = process.env.SMART_SHOTS!, st = JSON.parse(readFileSync(process.env.SMART_STATE!, 'utf8')) as Record<string, { email: string; ac: string }>;
for (const [k, name] of [['p', 'phonetics'], ['m', 'martial'], ['t', 'two']] as const) test(name, async ({ page }) => {
  test.setTimeout(110_000); page.setDefaultTimeout(8000); const { email, ac } = st[k], say = (w: string, x: string) => console.log(`## ${name} ${w}: ${x.replace(/\s*\n\s*/g, ' | ').slice(0, 900)}`);
  const see = async (n: string) => { await page.waitForTimeout(900); await page.screenshot({ path: `${DIR}Q296-${name}--${n}.png` }); const x = await page.locator('body').innerText(); say(n, x); return x; };
  await signIn(page, email); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(900);
  await page.getByText(/Explore →|Explore/).last().click(); await see('course'); await b(page, 'Use this course').click(); await page.waitForTimeout(500); await see('course-ask'); await b(page, /Approve/).last().click(); await page.waitForTimeout(1500); await see('course-done');
  for (const days of [0, 8, 15, 22, 60]) { sql(`alter table batch_teaching_paths disable trigger user; update batch_teaching_paths set created_at=now()-interval '${days} days' where academy_id='${ac}'; alter table batch_teaching_paths enable trigger user`); await page.reload(); await page.getByTestId('v6-today').waitFor(); const t = await see(`d${days}-today`); await b(page, /Next class/).first().click(); await page.waitForTimeout(700); const p = await see(`d${days}-plan`); console.log(`=> ${name} ${days} days after approval: Today "${/Week \d of 4[^|\n]*/.exec(t)?.[0] ?? (/of 4/.exec(t) ? 'of 4' : 'none')}", lesson "${/THEME\s*\n+\s*([^\n]+)/.exec(p)?.[1]}"`); await page.goBack(); }
  classNow(email, 20); await page.reload(); await page.getByTestId('v6-today').waitFor(); await see('running'); await b(page, /Feedback$/).last().click(); await page.waitForTimeout(1200); await see('feedback'); console.log(`=> ${name} feedback fields ${JSON.stringify(await page.locator('input,textarea').evaluateAll(e => e.map(x => `${x.getAttribute('aria-label')}=${(x as HTMLInputElement).value}`)))}`);
});
