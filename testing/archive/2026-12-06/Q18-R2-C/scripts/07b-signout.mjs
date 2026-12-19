// 07b: sign-out leg of 07 (rerun after a page.evaluate error on about:blank). Parent A hands-on: attendance (X-002, SC-002, SC-010, X-133, X-006), child switch with a late previous-child response (SC-006, X-021),
// reaction + signal then hostile remove/withdraw by B and coach2 (verify A intact), then sign out and signed-out probes (X-003 rows).
import { open, login, api, save, load, snap, body, BASE } from './lib.mjs';
const ids = load('ids.json'); const A = ids.parentA;
const mira = A.children[0].id, handA = A.feed[0].id, studentA = A.conn[0].student_id, linkA = A.conn[0].id;
const later = A.signals.find(s => s.starts_at.includes('17:19')).session_id;
const notes = [];
const P = await open(); const page = P.page;
try {
  await login(page, 'parentA'); const tA = page.__token;
  // sign out and signed-out probes
  await page.getByRole('button', { name: 'My family setup', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await page.waitForTimeout(1500);
  const confirm = page.getByRole('button', { name: /^Sign out$/ }); if (await confirm.count() && !(await page.getByLabel('Email address', { exact: true }).count())) await confirm.last().click();
  await page.getByLabel('Email address', { exact: true }).waitFor({ timeout: 20000 });
  for (const id of ['parent-attendance-X-003', 'parent-notification-badge-X-003', 'parent-quick-signals-X-003', 'parent-reactions-X-003']) await snap(page, id, '01-signed-out');
  await page.goBack().catch(() => {}); await page.waitForTimeout(3000); const so2 = await body(page); notes.push('back url ' + page.url());
  await page.goto(BASE + '/parent'); await page.waitForTimeout(4000); const so1 = await body(page);
  await page.reload(); await page.waitForTimeout(4000); const so3 = await body(page);
  const store = await page.evaluate(() => ({ url: location.href, s: Object.keys(sessionStorage), l: Object.keys(localStorage) })).catch(e => 'n/a ' + page.url());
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
} catch (e) { notes.push('ERR ' + String(e).slice(0, 300)); console.log(await body(page)); }
save('diag-07b-signout.json', { notes, diag: P.diag }); console.log(JSON.stringify(notes, null, 1)); await P.browser.close();
