// Concurrency (two tabs / double tap), session ended before an action (token rejected by the server), earlier-reaction load failure (SC-014),
// undo of reaction and signal (remove leg for DB rows).
import { open, save, snap, body, login, api } from './lib.mjs';
const N = {}; const ONLY = process.argv[2]?.split(','); const R = async (k, f) => { if (ONLY && !ONLY.includes(k)) return; try { await f(); } catch (e) { N[k + '_err'] = String(e).slice(0, 200); } console.log(k, JSON.stringify(N[k] ?? N[k + '_err'])); };
const T1 = await open(); const p1 = T1.page; await login(p1, 'parentA'); const tok = p1.__token;
const T2 = await open({ browser: T1.browser }); const p2 = T2.page; await login(p2, 'parentA');
const mira = async p => { await p.getByRole('tab', { name: 'Parent Home', exact: true }).click(); await p.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await p.waitForTimeout(2500); };
await mira(p1); await mira(p2);
const sig = async () => (await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, tok)).text.match(/"kind":("[a-z_]+"|null)/g);
await R('signalsTwoTabs', async () => {
  await p1.getByRole('button', { name: 'Running late', exact: true }).nth(1).click(); await p1.waitForTimeout(3000);
  await p2.getByRole('button', { name: 'Missing today', exact: true }).nth(1).click(); await p2.waitForTimeout(3000);
  const t1 = ((await body(p1)).match(/[^\n]*sent to coach at[^\n]*/g) || []).join(' | '), t2 = ((await body(p2)).match(/[^\n]*sent to coach at[^\n]*/g) || []).join(' | ');
  await p1.getByRole('button', { name: 'Running late', exact: true }).nth(1).scrollIntoViewIfNeeded(); await snap(p1, 'parent-quick-signals-X-009', '01-tab1-stale');
  await p2.getByRole('button', { name: 'Missing today', exact: true }).nth(1).scrollIntoViewIfNeeded(); await snap(p2, 'parent-quick-signals-X-009', '02-tab2-latest');
  await p1.reload(); await p1.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await mira(p1);
  N.signalsTwoTabs = { tab1: t1, tab2: t2, tab1AfterReload: ((await body(p1)).match(/[^\n]*sent to coach at[^\n]*/g) || []).join(' | '), stored: await sig() };
  await p1.getByRole('button', { name: 'Missing today', exact: true }).nth(1).scrollIntoViewIfNeeded(); await snap(p1, 'parent-quick-signals-X-009', '03-tab1-after-reload');
});
await R('reactionsTwoTabs', async () => {
  await mira(p2);
  await p1.getByRole('button', { name: 'Thank you', exact: true }).first().click(); await p1.waitForTimeout(3000);
  await p2.getByRole('button', { name: 'We will try this', exact: true }).first().click(); await p2.waitForTimeout(3000);
  const rows = (await api('GET', '/rest/v1/feedback_reactions?select=reaction', null, tok)).text;
  await p1.getByRole('button', { name: 'Helpful', exact: true }).first().scrollIntoViewIfNeeded(); await snap(p1, 'parent-reactions-X-009', '01-tab1');
  await p2.getByRole('button', { name: 'Helpful', exact: true }).first().scrollIntoViewIfNeeded(); await snap(p2, 'parent-reactions-X-009', '02-tab2');
  N.reactionsTwoTabs = { tab1: ((await body(p1)).match(/[^\n]*· sent to coach/g) || []).join('|'), tab2: ((await body(p2)).match(/[^\n]*· sent to coach/g) || []).join('|'), rows };
});
await R('attendanceDouble', async () => {
  let calls = 0; p1.on('request', r => { if (r.url().includes('get_parent_attendance_sessions')) calls++; });
  await p1.getByRole('button', { name: 'Refresh attendance', exact: true }).dblclick(); await p1.waitForTimeout(4000);
  N.attendanceDouble = { calls, text: ((await body(p1)).match(/Coach recorded[^\n]*/g) || []).join('|'), alerts: (await p1.getByRole('alert').allInnerTexts()).join('/') };
  await p1.getByText('Class attendance', { exact: true }).scrollIntoViewIfNeeded(); await snap(p1, 'parent-attendance-X-024', '01-after-double-refresh');
});
await R('markReadTwoTabs', async () => {
  const b1 = await p1.getByRole('button', { name: 'Mark as read', exact: true }).count(), b2 = await p2.getByRole('button', { name: 'Mark as read', exact: true }).count();
  if (b1) await p1.getByRole('button', { name: 'Mark as read', exact: true }).dblclick(); if (b2) await p2.getByRole('button', { name: 'Mark as read', exact: true }).click(); await p1.waitForTimeout(2500);
  N.markReadTwoTabs = { before: [b1, b2], after: [await p1.getByText(/new update from your coach/).count(), await p2.getByText(/new update from your coach/).count()], errors: (await p1.getByRole('alert').allInnerTexts()).join('/') };
  await snap(p1, 'parent-notification-badge-X-024', '01-tab1-after-double-tap'); await snap(p2, 'parent-notification-badge-X-024', '02-tab2');
  await snap(p1, 'parent-notification-badge-SC-005', '01-no-banner-after-read');
  await p1.reload(); await p1.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await mira(p1);
  N.markReadTwoTabs.afterReload = await p1.getByText(/new update from your coach/).count();
  await snap(p1, 'parent-notification-badge-SC-005', '02-no-banner-after-reload', true);
});
await R('todoConflict', async () => {
  await p1.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await p1.getByRole('button', { name: 'Add a reminder', exact: true }).click();
  await p1.getByLabel('Reminder', { exact: true }).fill('Q43 double-tap reminder');
  await p1.getByRole('button', { name: 'Save family record', exact: true }).dblclick(); await p1.waitForTimeout(4000);
  const dbl = ((await api('GET', '/rest/v1/family_todos?select=title', null, tok)).text.match(/Q43 double-tap reminder/g) || []).length;
  await snap(p1, 'parent-prd-trace-Q7-003', '01-double-tap-save');
  // two tabs: tab2 (stale) adds while tab1 adds; then both reload
  await p2.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await p2.getByRole('button', { name: 'Add a reminder', exact: true }).click();
  await p2.getByLabel('Reminder', { exact: true }).fill('Q43 tab2 reminder'); await p2.getByRole('button', { name: 'Save family record', exact: true }).click(); await p2.waitForTimeout(3500);
  await p1.reload(); await p1.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await p1.waitForTimeout(2500);
  const t = await body(p1);
  N.todoConflict = { doubleTapRows: dbl, tab1SeesBoth: /Q43 double-tap reminder/.test(t) && /Q43 tab2 reminder/.test(t), rows: ((await api('GET', '/rest/v1/family_todos?select=title', null, tok)).text.match(/"title":"[^"]+"/g) || []) };
  await snap(p1, 'core-parent-workspace-X-013', '01-tab1-after-reload-both-kept', true);
  await snap(p1, 'parent-prd-trace-Q7-003', '02-two-tabs-both-kept', true);
});
await R('earlierReactionLoadFails', async () => {
  await mira(p1); await p1.getByRole('button', { name: 'Thank you', exact: true }).first().click(); await p1.waitForTimeout(3000);
  N.reactionBefore = (await api('GET', '/rest/v1/feedback_reactions?select=reaction', null, tok)).text;
  const T3 = await open({ browser: T1.browser }); const p3 = T3.page;
  await p3.route('**/rest/v1/feedback_reactions*', r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{"message":"QA forced"}', contentType: 'application/json' }) : r.continue());
  await login(p3, 'parentA'); await mira(p3);
  const l = p3.getByText('Let your coach know:').first(); if (await l.count()) await l.scrollIntoViewIfNeeded();
  N.earlierReactionLoadFails = { before: N.reactionBefore, text: ((await body(p3)).match(/[^\n]*(sent to coach|could not|earlier)[^\n]*/gi) || []).join(' | '), alerts: (await p3.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200), near: ((await body(p3)).match(/Let your coach know:[\s\S]{0,200}/) || [''])[0].replace(/\n/g, ' | ') };
  await snap(p3, 'parent-reactions-SC-014', '01-earlier-reaction-load-failed'); await T3.ctx.close();
});
const expire = r => { const h = { ...r.request().headers() }; if (h.authorization && !h.authorization.includes('sb_publishable')) h.authorization = 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJleHAiOjF9.expired'; return r.continue({ headers: h }); };
await R('sessionEnded', async () => {
  await mira(p2); await p2.route('**/rest/v1/**', expire); const out = {};
  await p2.getByRole('button', { name: 'Dropped off', exact: true }).nth(1).click(); await p2.waitForTimeout(3000);
  out.signal = (await p2.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200); out.signInShown = await p2.getByLabel('Email address', { exact: true }).count();
  await p2.getByRole('button', { name: 'Dropped off', exact: true }).nth(1).scrollIntoViewIfNeeded(); await snap(p2, 'parent-quick-signals-X-012', '01-session-ended');
  await p2.getByRole('button', { name: 'Helpful', exact: true }).first().click(); await p2.waitForTimeout(3000);
  out.reaction = (await p2.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 300);
  await p2.getByRole('button', { name: 'Helpful', exact: true }).first().scrollIntoViewIfNeeded(); await snap(p2, 'parent-reactions-X-012', '01-session-ended');
  await p2.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await p2.getByRole('button', { name: 'Add a reminder', exact: true }).click();
  await p2.getByLabel('Reminder', { exact: true }).fill('Q43 expired-session reminder'); await p2.getByRole('button', { name: 'Save family record', exact: true }).click(); await p2.waitForTimeout(3500);
  out.todo = (await p2.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 300); out.signInShownEnd = await p2.getByLabel('Email address', { exact: true }).count();
  await snap(p2, 'core-parent-workspace-X-016', '01-session-ended');
  await p2.unroute('**/rest/v1/**', expire);
  out.stored = { todo: ((await api('GET', '/rest/v1/family_todos?select=title', null, tok)).text.match(/expired-session/g) || []).length, signals: await sig(), reactions: (await api('GET', '/rest/v1/feedback_reactions?select=reaction', null, tok)).text };
  N.sessionEnded = out;
});
await R('undo', async () => {
  await p1.reload(); await p1.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await mira(p1);
  const u = p1.getByRole('button', { name: 'Undo reaction', exact: true }).first(); if (await u.count()) { await u.click(); await p1.waitForTimeout(3000); }
  const us = p1.getByRole('button', { name: 'Undo', exact: true }).first(); if (await us.count()) { await us.scrollIntoViewIfNeeded(); await us.click(); await p1.waitForTimeout(3000); }
  N.undo = { reactions: (await api('GET', '/rest/v1/feedback_reactions?select=reaction', null, tok)).text, signals: await sig() };
  await snap(p1, 'parent-reactions-X-007', '01-after-undo', true); await snap(p1, 'parent-quick-signals-X-007', '01-after-undo', true);
});
save(ONLY ? 'diag-13b.json' : 'diag-13.json', { N, d1: T1.diag, d2: T2.diag }); await T1.browser.close();
