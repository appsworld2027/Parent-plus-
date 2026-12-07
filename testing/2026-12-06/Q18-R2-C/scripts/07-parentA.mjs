// Parent A hands-on: attendance (X-002, SC-002, SC-010, X-133, X-006), child switch with a late previous-child response (SC-006, X-021),
// reaction + signal then hostile remove/withdraw by B and coach2 (verify A intact), then sign out and signed-out probes (X-003 rows).
import { open, login, api, save, load, snap, body, BASE } from './lib.mjs';
const ids = load('ids.json'); const A = ids.parentA;
const mira = A.children[0].id, handA = A.feed[0].id, studentA = A.conn[0].student_id, linkA = A.conn[0].id;
const later = A.signals.find(s => s.starts_at.includes('17:19')).session_id;
const notes = [];
const P = await open(); const page = P.page;
const att = async () => ((await body(page)).match(/Class attendance[\s\S]*?(?=Messages with|Make a little time)/) || [''])[0];
try {
  await login(page, 'parentA'); await page.waitForTimeout(2000);
  const a1 = await att(); notes.push('A attendance (Mira): ' + a1.replace(/\n/g, ' | '));
  await page.getByText('Class attendance', { exact: true }).scrollIntoViewIfNeeded();
  for (const id of ['parent-attendance-X-002', 'parent-attendance-SC-002', 'parent-attendance-SC-010', 'parent-prd-trace-X-133']) await snap(page, id, '01-parentA-attendance-Mira');
  // switch to Ravi with Mira's attendance response delayed
  let delayed = 0;
  await page.route('**/rest/v1/rpc/get_parent_attendance_sessions', async r => { const b = r.request().postDataJSON(); if (b?.target_child === mira && delayed++ < 3) { await new Promise(x => setTimeout(x, 5000)); } await r.continue(); });
  await page.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click();
  await page.getByRole('button', { name: 'Refresh attendance', exact: true }).click().catch(() => notes.push('no refresh btn'));
  await page.waitForTimeout(300);
  await page.getByRole('tab', { name: 'Choose child Ravi Nair', exact: true }).click();
  await page.waitForTimeout(7000);
  const a2 = await att(); notes.push(`after switch to Ravi with Mira response delayed (${delayed} delayed): ` + a2.replace(/\n/g, ' | '));
  notes.push('Ravi selected: ' + await page.getByRole('tab', { name: 'Choose child Ravi Nair', exact: true }).getAttribute('aria-selected'));
  await page.getByText('Class attendance', { exact: true }).scrollIntoViewIfNeeded();
  await snap(page, 'parent-attendance-SC-006', '01-ravi-after-late-mira-response');
  await snap(page, 'parent-prd-trace-X-021', '01-switched-to-Ravi');
  const fullR = await body(page); notes.push('Ravi view mentions Mira feedback note: ' + /Mira Test shaped/.test(fullR));
  await snap(page, 'parent-prd-trace-X-021', '02-Ravi-full', true);
  await page.unroute('**/rest/v1/rpc/get_parent_attendance_sessions');
  await page.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await page.waitForTimeout(3000);
  const fullM = await body(page); notes.push('Mira view has Mira feedback: ' + /Mira Test shaped/.test(fullM));
  await snap(page, 'parent-prd-trace-X-021', '03-back-to-Mira', true);
  // reaction + later-class signal
  await page.getByRole('button', { name: 'Thank you', exact: true }).first().click(); await page.waitForTimeout(3000);
  notes.push('after Thank you: ' + ((await body(page)).match(/[^\n]*(Thank you|reaction)[^\n]*/gi) || []).join(' | '));
  const late = page.getByRole('button', { name: 'Running late', exact: true }).nth(1);
  await late.scrollIntoViewIfNeeded(); await late.click(); await page.waitForTimeout(3500);
  notes.push('after Running late: ' + ((await body(page)).match(/[^\n]*sent to coach[^\n]*/gi) || ['none']).join(' | '));
  const tA = page.__token;
  const before = { r: (await api('GET', `/rest/v1/feedback_reactions?select=*&handoff_id=eq.${handA}`, null, tA)).text, s: (await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, tA)).text };
  // hostile remove/withdraw by B and coach2
  const hostile = [];
  for (const who of ['parentB', 'coach2']) {
    const H = await open({ browser: P.browser }); await login(H.page, who); const t = H.page.__token;
    hostile.push({ who, remove: (await api('POST', '/rest/v1/rpc/remove_feedback_reaction', { target_handoff: handA }, t)).status, withdraw: (await api('POST', '/rest/v1/rpc/withdraw_parent_signal', { target_session: later, target_student: studentA }, t)).status, rename: (await api('PATCH', `/rest/v1/family_children?id=eq.${mira}`, { name: 'Q43 renamed' }, t)).text });
    await H.ctx.close();
  }
  const after = { r: (await api('GET', `/rest/v1/feedback_reactions?select=*&handoff_id=eq.${handA}`, null, tA)).text, s: (await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, tA)).text, child: (await api('GET', `/rest/v1/family_children?select=name&id=eq.${mira}`, null, tA)).text };
  notes.push({ hostile, reaction_unchanged: before.r === after.r, signals_unchanged: before.s === after.s, child_after: after.child, reaction_after: after.r.slice(0, 200) });
  await page.reload(); await page.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 60000 }); await page.waitForTimeout(4000);
  await page.getByRole('button', { name: 'Thank you', exact: true }).first().scrollIntoViewIfNeeded();
  for (const id of ['parent-reactions-X-004', 'parent-quick-signals-X-004']) await snap(page, id, '03-parentA-intact-after-coach2-attempts', true);
  await snap(page, 'parent-quick-signals-X-005', '03-parentA-intact-after-parentB-attempts', true);
  // X-006: reload / second device
  const r1 = await att(); const dev2 = await open({ browser: P.browser }); await login(dev2.page, 'parentA'); await dev2.page.waitForTimeout(2500);
  const r2 = ((await body(dev2.page)).match(/Class attendance[\s\S]*?(?=Messages with|Make a little time)/) || [''])[0];
  notes.push('X-006 reload==second device: ' + (r1 === r2) + ' :: ' + r2.replace(/\n/g, ' | '));
  await dev2.page.getByText('Class attendance', { exact: true }).scrollIntoViewIfNeeded(); await snap(dev2.page, 'parent-attendance-X-006', '02-second-device');
  await page.getByText('Class attendance', { exact: true }).scrollIntoViewIfNeeded(); await snap(page, 'parent-attendance-X-006', '01-after-reload');
  await dev2.ctx.close();
  // sign out and signed-out probes
  await page.getByRole('button', { name: 'My family setup', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await page.waitForTimeout(1500);
  const confirm = page.getByRole('button', { name: /^Sign out$/ }); if (await confirm.count() && !(await page.getByLabel('Email address', { exact: true }).count())) await confirm.last().click();
  await page.getByLabel('Email address', { exact: true }).waitFor({ timeout: 20000 });
  for (const id of ['parent-attendance-X-003', 'parent-notification-badge-X-003', 'parent-quick-signals-X-003', 'parent-reactions-X-003']) await snap(page, id, '01-signed-out');
  await page.goto(BASE + '/parent'); await page.waitForTimeout(4000); const so1 = await body(page);
  await page.goBack().catch(() => {}); await page.waitForTimeout(3000); const so2 = await body(page);
  await page.reload(); await page.waitForTimeout(4000); const so3 = await body(page);
  const store = await page.evaluate(() => ({ s: Object.keys(sessionStorage), l: Object.keys(localStorage) }));
  notes.push({ direct_signin: /Sign in/.test(so1) && !/Mira/.test(so1), back_signin: /Sign in/.test(so2) && !/Mira/.test(so2), reload_signin: /Sign in/.test(so3) && !/Mira/.test(so3), store });
  for (const id of ['parent-attendance-X-003', 'parent-notification-badge-X-003', 'parent-quick-signals-X-003', 'parent-reactions-X-003']) await snap(page, id, '02-direct-back-reload');
  const anon = {};
  anon.attendance = await api('POST', '/rest/v1/rpc/get_parent_attendance_sessions', { target_child: mira, target_day: '2026-12-06', after_start: null, after_id: null }, null);
  anon.feed = await api('GET', '/rest/v1/parent_feedback_feed?select=*', null, null);
  anon.markRead = await api('POST', '/rest/v1/rpc/mark_family_thread_read', { target_link: linkA }, null);
  anon.signals = await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, null);
  anon.sendSignal = await api('POST', '/rest/v1/rpc/send_parent_signal', { target_session: later, target_student: studentA, signal: 'dropped_off' }, null);
  anon.reactions = await api('GET', `/rest/v1/feedback_reactions?select=*`, null, null);
  anon.react = await api('POST', '/rest/v1/rpc/react_to_feedback', { target_handoff: handA, reaction_kind: 'helpful' }, null);
  anon.old_token_after_signout = await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, tA);
  notes.push({ anon: Object.fromEntries(Object.entries(anon).map(([k, v]) => [k, `${v.status} ${v.text.slice(0, 120)}`])) });
} catch (e) { notes.push('ERR ' + String(e).slice(0, 300)); console.log(await body(page)); await snap(page, 'Q43-A', '99-fail'); }
save('diag-07-parentA.json', { notes, diag: P.diag }); console.log(JSON.stringify(notes, null, 1)); await P.browser.close();
