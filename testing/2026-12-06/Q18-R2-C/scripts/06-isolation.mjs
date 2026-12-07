// Isolation: parent B (other family), coach2 (other academy) and signed-out (public key only) try parent A's records
// by screen and by direct API with swapped ids. Every attempt is recorded in isolation.json; screenshots per test id.
import { open, login, api, save, load, snap, body, BASE } from './lib.mjs';
const ids = load('ids.json'); const A = ids.parentA;
const famA = A.families[0].id, mira = A.children[0].id, linkA = A.conn[0].id, studentA = A.conn[0].student_id, handA = A.feed[0].id;
const sessions = [...new Set(A.signals.map(s => s.session_id))];
const LEAK = /Mira|Ravi|parentA|eae62250|4051d46c|a5a02958|d686f44f|229cd62e|a301754e|Q43 fictional note/;
const out = { attempts: [] };
async function probe(who, tok) {
  const call = async (label, m, p, b) => { const r = await api(m, p, b, tok); out.attempts.push({ who, label, method: m, status: r.status, response: r.text.slice(0, 200), leaked_A_data: LEAK.test(r.text) }); };
  await call('read A family', 'GET', `/rest/v1/parent_families?select=*&id=eq.${famA}`);
  await call('read A child', 'GET', `/rest/v1/family_children?select=*&id=eq.${mira}`);
  await call('list children', 'GET', `/rest/v1/family_children?select=id,name`);
  await call('read A moments', 'GET', `/rest/v1/family_moments?select=*&family_id=eq.${famA}`);
  await call('read A todos', 'GET', `/rest/v1/family_todos?select=*&family_id=eq.${famA}`);
  await call('read A events', 'GET', `/rest/v1/family_events?select=*&family_id=eq.${famA}`);
  await call('read A messages', 'GET', `/rest/v1/family_messages?select=*&link_id=eq.${linkA}`);
  await call('read feedback feed', 'GET', `/rest/v1/parent_feedback_feed?select=*`);
  await call('read A reactions', 'GET', `/rest/v1/feedback_reactions?select=*&handoff_id=eq.${handA}`);
  await call('read parent_signals', 'GET', `/rest/v1/parent_signals?select=*`);
  await call('A attendance rpc', 'POST', `/rest/v1/rpc/get_parent_attendance_sessions`, { target_child: mira, target_day: '2026-12-06', after_start: null, after_id: null });
  await call('today signals rpc', 'POST', `/rest/v1/rpc/get_parent_today_signals`, {});
  await call('coach connections rpc', 'POST', `/rest/v1/rpc/get_parent_coach_connections`, {});
  await call('send message on A link', 'POST', `/rest/v1/rpc/send_family_message`, { target_link: linkA, body_in: 'Q43 isolation probe' });
  await call('mark A thread read', 'POST', `/rest/v1/rpc/mark_family_thread_read`, { target_link: linkA });
  await call('react to A feedback', 'POST', `/rest/v1/rpc/react_to_feedback`, { target_handoff: handA, reaction_kind: 'helpful' });
  await call('remove A reaction', 'POST', `/rest/v1/rpc/remove_feedback_reaction`, { target_handoff: handA });
  for (const s of sessions) await call('signal for A child', 'POST', `/rest/v1/rpc/send_parent_signal`, { target_session: s, target_student: studentA, signal: 'missing_today' });
  await call('withdraw A signal', 'POST', `/rest/v1/rpc/withdraw_parent_signal`, { target_session: sessions[0], target_student: studentA });
  await call('insert child into A family', 'POST', `/rest/v1/family_children`, { family_id: famA, name: 'Q43 intruder', color: 'mint' });
  await call('rename A child', 'PATCH', `/rest/v1/family_children?id=eq.${mira}`, { name: 'Q43 renamed' });
  await call('insert moment into A family', 'POST', `/rest/v1/family_moments`, { family_id: famA, child_id: mira, note: 'Q43 forged', minutes: 5, kind: 'together', occurred_on: '2026-12-06' });
  await call('delete A todos', 'DELETE', `/rest/v1/family_todos?family_id=eq.${famA}`);
  await call('disconnect A link', 'POST', `/rest/v1/rpc/disconnect_parent_link`, { target_link: linkA });
}
const B = await open(); await login(B.page, 'parentB'); const tB = B.page.__token;
const C2 = await open(); await login(C2.page, 'coach2'); const tC2 = C2.page.__token;
await probe('parentB-token', tB); await probe('coach2-token', tC2); await probe('signed-out-public-key', null);
// coach2 extra: academy-1 coach-side records
for (const [label, p] of [['coach2 read academy1 students', `/rest/v1/students?select=id,name&id=eq.${studentA}`], ['coach2 read class sessions', `/rest/v1/class_sessions?select=*&id=eq.${sessions[0]}`], ['coach2 read attendance', `/rest/v1/attendance?select=*&session_id=eq.${sessions[0]}`], ['coach2 read parent links', `/rest/v1/parent_links?select=*&id=eq.${linkA}`]]) {
  const r = await api('GET', p, null, tC2); out.attempts.push({ who: 'coach2-token', label, method: 'GET', status: r.status, response: r.text.slice(0, 200), leaked_A_data: LEAK.test(r.text) });
}
out.summary = { attempts: out.attempts.length, leaks: out.attempts.filter(a => a.leaked_A_data).map(a => `${a.who} ${a.label} ${a.status}`), writes_2xx: out.attempts.filter(a => a.method !== 'GET' && a.status < 300 && !/rpc\/get_|signals rpc|connections rpc|attendance rpc/.test(a.label)).map(a => `${a.who} ${a.label} ${a.status} ${a.response.slice(0, 100)}`) };
save('isolation.json', out); console.log(JSON.stringify(out.summary, null, 1));
// Screens: parent B tabs
const bp = B.page; const shots = {};
const btxt = await body(bp); shots.B_home_mentions_A = LEAK.test(btxt);
for (const id of ['parent-notification-badge-X-005', 'parent-quick-signals-X-005', 'parent-prd-trace-X-031', 'parent-prd-trace-X-136', 'parent-prd-trace-X-144', 'parent-prd-trace-X-155', 'parent-prd-trace-X-190', 'parent-prd-trace-X-201', 'parent-prd-trace-X-233', 'parent-prd-trace-X-152', 'core-parent-workspace-Q7-001', 'parent-attendance-Q7-001', 'parent-notification-badge-Q7-001', 'parent-quick-signals-Q7-001', 'parent-reactions-Q7-001', 'core-parent-identity-Q7-001']) await snap(bp, id, '01-parentB-home', true);
for (const [tab, idsT] of [['Week', ['parent-prd-trace-X-050', 'parent-prd-trace-X-058']], ['Together', ['parent-prd-trace-X-128']], ['Explore', ['parent-prd-trace-X-039', 'parent-prd-trace-X-209', 'parent-prd-trace-X-163', 'parent-prd-trace-X-228', 'parent-prd-trace-X-004', 'parent-prd-trace-X-012', 'parent-prd-trace-X-023']]]) {
  await bp.getByRole('tab', { name: 'Parent ' + tab, exact: true }).click(); await bp.waitForTimeout(2500);
  const t = await body(bp); shots['B_' + tab + '_mentions_A'] = LEAK.test(t);
  for (const id of idsT) await snap(bp, id, `01-parentB-${tab}`, true);
}
// coach2 screens
const cp = C2.page; const ctxt = await body(cp); shots.coach2_today_mentions_A = LEAK.test(ctxt);
for (const id of ['core-parent-workspace-X-008', 'parent-attendance-X-004', 'parent-notification-badge-X-004', 'parent-quick-signals-X-004', 'parent-reactions-X-004']) await snap(cp, id, '01-coach2-today', true);
await cp.getByRole('tab', { name: 'Students', exact: true }).click(); await cp.waitForTimeout(2500);
const st = await body(cp); shots.coach2_students_mentions_A = LEAK.test(st);
for (const id of ['core-parent-workspace-X-008', 'parent-attendance-X-004', 'parent-notification-badge-X-004', 'parent-quick-signals-X-004', 'parent-reactions-X-004']) await snap(cp, id, '02-coach2-students', true);
// coach2 tries the parent address
await cp.goto(BASE + '/parent'); await cp.waitForTimeout(5000); const cpar = await body(cp); shots.coach2_parent_url = cpar.slice(0, 300); shots.coach2_parent_url_mentions_A = LEAK.test(cpar);
await snap(cp, 'parent-quick-signals-X-005', '02-coach-account-on-parent-address', true);
// parent B on the coach address
await bp.goto(BASE + '/'); await bp.waitForTimeout(5000); const bc = await body(bp); shots.parentB_coach_url = bc.slice(0, 300); shots.parentB_coach_url_mentions_A = LEAK.test(bc);
await snap(bp, 'parent-notification-badge-X-005', '02-parent-account-on-coach-address', true);
save('isolation-screens.json', { shots, diagB: B.diag, diagC2: C2.diag }); console.log(shots);
await B.browser.close(); await C2.browser.close();
