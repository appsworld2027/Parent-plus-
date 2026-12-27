// P296 round 3: each coach type at the stage where V6 starts it (01-PRODUCT-SPEC section 2). The rows are arranged in the disposable local database. Its next-step card, and where a tap leads.
// EXPECTED (written first, expected-types.ts and the library's words): the step is the type's own; it opens a screen that works for this role; staff see nothing only the owner may do.
import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { b, signIn, sql, watch } from '../real';
const DIR = process.env.SMART_SHOTS!, st = JSON.parse(readFileSync(process.env.SMART_TYPES!, 'utf8')) as Record<string, { email: string }>;
const own = (k: string) => `(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${st[k].email}')`;
const noCourse = (k: string) => sql(`delete from batch_teaching_paths where academy_id=${own(k)}`), noKids = (k: string) => sql(`delete from batch_students where academy_id=${own(k)}; delete from students where academy_id=${own(k)}`);
/** The class of today ended twenty minutes ago; every other class of today is cancelled. */
const ended = (k: string) => { sql(`update class_sessions set status='cancelled' where academy_id=${own(k)} and starts_at::date=now()::date`); sql(`update class_sessions set status='scheduled', starts_at=date_trunc('minute',now())-interval '80 min', ends_at=date_trunc('minute',now())-interval '20 min' where id=(select id from class_sessions where academy_id=${own(k)} and starts_at::date=now()::date order by starts_at limit 1)`); };
const words = async (p: Page) => { await p.waitForTimeout(1300); return (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/^coachplus\. \| [^|]+\| 🔔 \| ☰ \| /, ''); };
test.describe.configure({ timeout: 100_000 });
const PLAN: [string, string[], () => void, RegExp][] = [
  ['s5-owner', ['p9', 'p2', 'p10'], () => noCourse('p9'), /Agree one course|Meet your students|Check the student list/], ['s5-many', ['p5'], () => noCourse('p5'), /Confirm the course for every/], ['s5-home', ['p6'], () => noCourse('p6'), /Pick four easy/],
  ['s6-part', ['p7'], () => noKids('p7'), /one sitting/], ['s9-full', ['p8'], () => ended('p8'), /families see the work/], ['s9-places', ['p12'], () => ended('p12'), /before you travel/], ['s9-admin', ['p10x'], () => undefined, /./],
];
for (const [name, who, arrange, step] of PLAN) test(name, async ({ browser }) => {
  if (who[0] === 'p10x') return; arrange();
  if (who[0] === 'p9') { await go(browser, who, step); ended('p9'); sql(`insert into batch_teaching_paths(academy_id,batch_id,version,stages,created_by,created_at) select b.academy_id,b.id,1,'[{"name":"A"},{"name":"B"},{"name":"C"},{"name":"D"}]',a.owner_id,now()-interval '2 days' from batches b join academies a on a.id=b.academy_id where b.academy_id=${own('p9')}`); await go(browser, ['p9', 'p2', 'p10'], /Tell parents about today|Write a line about today|register was saved/, '-s9'); return; }
  await go(browser, who, step);
});
async function go(browser: import('@playwright/test').Browser, who: string[], step: RegExp, tag = '') {
  await Promise.all(who.map(async k => { const page = await (await browser.newContext({ viewport: { width: 390, height: 812 }, timezoneId: 'Asia/Kolkata' })).newPage(); page.setDefaultTimeout(8000); const log = watch(page);
    await signIn(page, st[k].email); await page.getByTestId('v6-today').waitFor(); console.log(`=> ${k}${tag} Today: ${(await words(page)).slice(0, 520)}`); await page.screenshot({ path: `${DIR}Q296e-${k}${tag}--today.png` });
    const card = page.getByText(step).first(); if (!await card.count()) { console.log(`=> ${k}${tag} NO STEP`); return; }
    await card.click(); console.log(`=> ${k}${tag} opened: ${(await words(page)).slice(0, 330)}`); await page.screenshot({ path: `${DIR}Q296e-${k}${tag}--opened.png` });
    if (k === 'p10') { await page.goto('/'); await words(page); await b(page, /^Growth/).last().click(); await b(page, /opportunities/).first().click(); await b(page, /weekend batch/).first().click(); console.log(`=> ${k}${tag} weekend: ${(await words(page)).slice(0, 330)}`); await page.screenshot({ path: `${DIR}Q296e-${k}${tag}--weekend.png` }); }
    if (log.length) console.log(`=> ${k}${tag} errors ${log.slice(0, 4).join(' ; ')}`); })); }
