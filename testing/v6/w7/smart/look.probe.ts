// P296 in the browser, real local services: four new coaches from Welcome to Today, then the screens the matrix speaks about.
import { test } from '@playwright/test';
import { b, onboard, sql, watch, type Coach } from '../real';
const DIR = process.env.SMART_SHOTS!, T = Date.now().toString(36);
const COACHES: (Coach & { id: string })[] = [
  { id: 'martial', email: `p296-m${T}@example.test`, name: 'Asha Rane', subjects: ['Martial arts'], gender: 'Female', week: 'Mon Wed 4pm Ages 9-12' },
  { id: 'phonetics', email: `p296-p${T}@example.test`, name: 'Neha Kale', subjects: ['Phonetics & Reading'], gender: 'Female', week: 'Mon Wed Fri 4pm Ages 6-8' },
  { id: 'skating', email: `p296-s${T}@example.test`, name: 'Ravi Joshi', subjects: ['Skating'], gender: 'Male', week: 'Tue Thu 4pm Evening 4 to 6' },
  { id: 'two', email: `p296-t${T}@example.test`, name: 'Isha Nair', subjects: ['Drawing & Art', 'Chess'], gender: 'Female', week: 'Mon Wed 4pm Drawing, Sat 10am Chess' },
];
for (const c of COACHES) test(c.id, async ({ page }) => {
  test.setTimeout(110_000); page.setDefaultTimeout(8000); const log = watch(page), say = (w: string, x: string) => console.log(`## ${c.id} ${w}: ${x.replace(/\s*\n\s*/g, ' | ').slice(0, 1100)}`);
  const see = async (n: string) => { await page.waitForTimeout(700); await page.screenshot({ path: `${DIR}Q296-${c.id}--${n}.png`, fullPage: false }); say(n, await page.locator('body').innerText()); };
  const more = ['Martial arts', 'Skating', 'Chess'];
  // Subjects behind "+ Other" are found by typing.
  await page.goto('/'); 
  await onboard(page, { ...c, subjects: c.subjects!.filter(s => !more.includes(s)) }, async n => { if (n === 'schedule' || n === 'welcome' || n === 'auth' || n === 'academy') return; if (n === 'profile') for (const s of c.subjects!.filter(x => more.includes(x))) { await b(page, /Other/).or(page.getByRole('checkbox', { name: /Other/ })).first().click(); await page.waitForTimeout(400); const box = page.getByPlaceholder(/subject|search/i).or(page.getByLabel(/subject|search/i)).last(); if (await box.count()) await box.fill(s).catch(() => undefined); await page.getByRole('checkbox', { name: s, exact: true }).or(b(page, s)).last().click(); await page.waitForTimeout(300); } if (n === 'snapshot') { await see('snapshot'); await page.getByText('Programme', { exact: true }).first().click(); await see('snapshot-programme'); } });
  await see('today');
  await b(page, /Next class/).first().click(); await see('plan'); await page.mouse.move(195, 500); await page.mouse.wheel(0, 2500); await see('plan-end');
  await page.goBack(); await page.waitForTimeout(500); await page.getByText('Explore', { exact: true }).last().click().catch(() => undefined); await see('roadmap');
  if (log.length) say('errors', log.join(' ; ')); console.log(`EMAIL ${c.id} ${c.email} ${sql(`select count(*) from class_sessions s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${c.email}'`)}`);
});
