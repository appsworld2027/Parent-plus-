// Q21 extras: duplicate sign-up, invalid attendance date, to-do complete/reopen, reaction Undo, media choices sheet,
// block/unblock and report on the parent thread (parent A), compliance wording, and "No class today" for parent B.
import { open, snap, BASE, save } from './lib.mjs';
import { login, signupVia, dump, ACADEMY } from './common.mjs';
const notes = [];
const step = async (name, page, fn) => { try { await fn(); } catch (e) { notes.push(`${name} ERR ${String(e).slice(0, 200)}`); await snap(page, 'Q21-extra', `99-${name}`).catch(() => {}); } };
const p = await open(); const page = p.page;
await step('dup-signup', page, async () => {
  await signupVia(page, BASE, '/parent', 'parentA'); await page.waitForTimeout(5000);
  notes.push('duplicate sign-up: ' + (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 250) + ' | family setup shown=' + (await page.getByLabel('Your parent name', { exact: true }).count()));
  await snap(page, 'parent-prd-trace-X-003', '01-duplicate-signup');
});
await step('signin', page, async () => { await page.goto(BASE + '/parent'); await login(page, BASE, 'parentA'); await page.waitForTimeout(5000); });
await step('attendance-date', page, async () => {
  const calls = []; page.on('request', r => { if (r.url().includes('get_parent_attendance_sessions')) calls.push(r.postData()); });
  const f = page.getByLabel('Attendance class date', { exact: true });
  for (const v of ['2026-02-30', 'abc', '2026-12-05']) { const n = calls.length; await f.fill(v); await page.getByRole('button', { name: 'Refresh attendance', exact: true }).click().catch(() => {}); await page.waitForTimeout(2500); notes.push(`attendance date ${v}: requests=${calls.length - n} text=${((await page.locator('body').innerText()).match(/Class attendance[\s\S]{0,260}/) || [''])[0].replace(/\n/g, ' | ').slice(60, 260)}`); await snap(page, 'parent-attendance-SC-009', `01-${v.replace(/[^0-9a-z-]/gi, '')}`); }
  await f.fill('2026-12-06'); await page.getByRole('button', { name: 'Refresh attendance', exact: true }).click().catch(() => {});
});
await step('todo-toggle', page, async () => {
  const c = page.getByRole('checkbox', { name: 'Q21 pack clay apron', exact: true });
  await c.scrollIntoViewIfNeeded(); await c.click(); await page.waitForTimeout(3000);
  notes.push('todo after complete: checked=' + await c.getAttribute('aria-checked') + ' metrics=' + ((await page.locator('body').innerText()).match(/Open to-dos\n\d+/) || [''])[0].replace('\n', ' '));
  await snap(page, 'parent-prd-trace-X-044', '01-todo-done');
  await c.click(); await page.waitForTimeout(3000);
  notes.push('todo after reopen: checked=' + await c.getAttribute('aria-checked'));
  await snap(page, 'parent-prd-trace-X-044', '02-todo-reopened');
});
await step('reaction-undo', page, async () => {
  const u = page.getByRole('button', { name: /Undo/ });
  notes.push('undo buttons visible near reactions: ' + await u.count());
  if (await u.count()) { await u.first().scrollIntoViewIfNeeded(); await u.first().click(); await page.waitForTimeout(3000); notes.push('after undo: ' + ((await page.locator('body').innerText()).match(/(Thank you|Helpful|We will try this) · sent to coach/) || ['no sent line'])[0]); await snap(page, 'parent-reactions-SC-004', '01-undone'); }
  else { const h = page.getByText('Let your coach know:').first(); await h.scrollIntoViewIfNeeded(); await snap(page, 'parent-reactions-SC-004', '01-no-undo'); }
});
await step('media-choices', page, async () => {
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await page.getByRole('button', { name: `Media permissions for ${ACADEMY}`, exact: true }).click(); await page.waitForTimeout(1500);
  const t = await page.locator('body').innerText();
  notes.push('media choices sheet: ' + (t.match(/Class media choices[\s\S]{0,700}/) || [''])[0].replace(/\n/g, ' | ').slice(0, 700));
  await snap(page, 'parent-prd-trace-X-206', '01-media-choices');
  await page.getByRole('button', { name: 'Close Parent form', exact: true }).click();
  const all = t; notes.push('compliance claims on screens: ' + (/(GDPR|DPDP|COPPA|compliant|compliance)/i.test(all) ? 'found' : 'none'));
});
await step('block-report', page, async () => {
  await page.getByRole('tab', { name: 'Parent Home', exact: true }).click(); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Block conversation', exact: true }).first().click(); await page.waitForTimeout(500);
  notes.push('block question: ' + ((await page.locator('body').innerText()).match(/Block this conversation\?[^\n]*/) || ['?'])[0]);
  await page.getByRole('button', { name: 'Confirm block', exact: true }).click(); await page.waitForTimeout(3000);
  notes.push(`after block: composer=${await page.getByLabel('Message', { exact: true }).count()} line=${((await page.locator('body').innerText()).match(/[^\n]*blocked[^\n]*/i) || ['?'])[0]}`);
  await page.getByRole('button', { name: 'Unblock conversation', exact: true }).first().scrollIntoViewIfNeeded(); await snap(page, 'parent-messages-SC-007', '01-blocked');
  await page.getByRole('button', { name: 'Unblock conversation', exact: true }).first().click(); await page.waitForTimeout(3000);
  notes.push(`after unblock composer=${await page.getByLabel('Message', { exact: true }).count()}`);
  await page.getByRole('button', { name: 'Report conversation', exact: true }).first().click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Send report', exact: true }).click(); await page.waitForTimeout(800);
  notes.push('empty report: ' + (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 150));
  await page.getByLabel('Reason for report', { exact: true }).fill('Q21 fictional report for QA; please ignore');
  await page.getByRole('button', { name: 'Send report', exact: true }).dblclick(); await page.waitForTimeout(4000);
  notes.push('after report: ' + ((await page.locator('body').innerText()).match(/Report received[^\n]*|Reported[^\n]*|PP-[A-Z0-9-]+/g) || ['?']).join(' | ').slice(0, 300));
  await page.getByText(/Reported/).first().scrollIntoViewIfNeeded().catch(() => {}); await snap(page, 'parent-messages-CP12.2-H', '01-reported');
});
save('diag-15-extra-A.json', { notes, diag: p.diag }); await p.browser.close();
const b = await open(); 
await step('B-no-class', b.page, async () => { await login(b.page, BASE, 'parentB'); await b.page.waitForTimeout(6000); const t = await b.page.locator('body').innerText(); notes.push(`B (no coach link) home: noClassToday=${t.includes('No class today')} runningLate=${t.includes('Running late')} banner=${/new update/.test(t)}`); const n = b.page.getByText('No class today').first(); if (await n.count()) await n.scrollIntoViewIfNeeded(); await snap(b.page, 'parent-quick-signals-SC-002', '01-no-class'); });
save('diag-15-extra.json', { notes, diagB: b.diag }); await b.browser.close();
for (const n of notes) console.log('-', n);
