// Lane CNT, layer 2: what a brand-new coach of each of the 24 subjects sees, on the real local services. CNT_ONLY=Chess,Yoga limits it.
import { appendFileSync, mkdirSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, classNow, onboard, sql, watch } from './real';
import { SUBJECTS } from './content/expected';
const DIR = process.env.CNT_SHOTS ?? '/tmp/claude-0/s/088294314898/scratchpad/cnt/shots/', only = process.env.CNT_ONLY?.split(',');
mkdirSync(DIR, { recursive: true });
const FOUR = ['Drawing & Art', 'Phonetics & Reading', 'Gymnastics', 'Football'];
for (const s of SUBJECTS.filter(x => !only || only.includes(x.name))) test(`cnt ${s.name}`, async ({ page }) => {
  const id = s.name.toLowerCase().replace(/[^a-z]+/g, '-'), email = `cnt-${id}-${Date.now().toString(36)}@example.test`, log = watch(page);
  const shot = async (n: string, wait = 600) => { await page.waitForTimeout(wait); await page.screenshot({ path: `${DIR}${id}--${n}.png` });
    const x = await page.evaluate(() => ({ r: document.querySelector('[data-testid^=v6-]')?.getAttribute('data-testid'), t: document.body.innerText.replace(/\s*\n\s*/g, ' | '), p: [...new Set([...document.querySelectorAll('img')].map(i => i.src.replace(/.*\/library\//, '')).filter(x => /activity|week|road|character|scene/.test(x)))] }));
    appendFileSync(`${DIR}words.jsonl`, `${JSON.stringify({ subject: s.name, screen: n, ...x })}\n`); };
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); await shot(n); } catch (e) { appendFileSync(`${DIR}words.jsonl`, `${JSON.stringify({ subject: s.name, screen: n, error: String(e).slice(0, 200) })}\n`); await page.screenshot({ path: `${DIR}${id}--${n}-ERR.png` }); } };
  const back = async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); };
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', subjects: FOUR.includes(s.name) ? [s.name] : [], week: 'Mon Wed Fri 4pm Little Stars, Tue Thu 5pm Teens' }, async n => {
    if (n === 'profile' && !FOUR.includes(s.name)) { await page.getByText('+ Other').click(); await page.getByRole('checkbox', { name: s.name, exact: true }).click(); }
    if (n === 'snapshot') await shot('0page', 400); });
  await shot('1today', 900);
  await step('2try', () => b(page, /Try this today/).first().click()); await back();
  await step('3plan', () => page.getByRole('button', { name: /open plan/i }).first().click()); await back();
  await step('4roadmap', () => page.getByText(/^(Explore|Open) →/).first().click()); await back();
  await step('5ideas', () => b(page, /^Ideas/).first().click()); await back();
  await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Aarav\nMira S'); await b(page, 'Add these students').click(); await page.waitForTimeout(1200);
  sql(`insert into enrolments(academy_id,student_id,batch_id,starts_on) select a.id,s.id,b.id,current_date-1 from academies a join auth.users u on u.id=a.owner_id join students s on s.academy_id=a.id join batches b on b.academy_id=a.id where u.email='${email}' on conflict do nothing`);
  classNow(email, 10); await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1500);
  await step('6live', async () => undefined);
  await step('7feedback', () => b(page, /Feedback$/).last().click());
  if (log.length) appendFileSync(`${DIR}words.jsonl`, `${JSON.stringify({ subject: s.name, screen: 'log', log: log.slice(0, 5) })}\n`);
});
