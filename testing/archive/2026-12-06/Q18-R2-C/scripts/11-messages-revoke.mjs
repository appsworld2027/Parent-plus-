// V4 S-38 coach leg: coach blocks Mira's thread (both sides refused while blocked, nothing stored, only the blocker unblocks),
// unblocks, reports (same request key twice -> same reference), report text not readable by coach/coach2/parents.
// Then messages SC-003 (blank/1000/1001) on the parent side, SC-004 (others refused) and revoke (identity X-034, prd X-199).
import { open, save, snap, body, login, api, load } from './lib.mjs';
const ids = load('ids.json'); const linkA = ids.parentA.conn[0].id, linkB = ids.parentB.conn[0].id, kabir = ids.parentB.children[0].id;
const notes = {};
const C = await open(); const cp = C.page; await login(cp, 'coach'); const tC = cp.__token;
const PA = await open({ browser: C.browser }); const pa = PA.page; await login(pa, 'parentA'); const tA = pa.__token;
const C2 = await open({ browser: C.browser }); await login(C2.page, 'coach2'); const tC2 = C2.page.__token;
const msgCount = async () => (JSON.parse((await api('GET', `/rest/v1/family_messages?select=id,body&link_id=eq.${linkA}`, null, tA)).text) || []).length;
async function profile(page, student) { await page.getByRole('tab', { name: 'Students', exact: true }).click(); await page.getByRole('button', { name: 'View profile for ' + student, exact: true }).click(); await page.getByText(/Parent connection/).first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1500); }
try {
  await profile(cp, 'Mira Test');
  notes.messagesSection = ((await body(cp)).match(/Messages\n[\s\S]{0,300}/) || [''])[0].replace(/\n/g, ' | ');
  const n0 = await msgCount();
  await cp.getByRole('button', { name: 'Block conversation', exact: true }).first().click(); await cp.waitForTimeout(500);
  await cp.getByRole('button', { name: 'Confirm block', exact: true }).click(); await cp.waitForTimeout(3000);
  notes.coachBlocked = { composer: await cp.getByLabel('Message', { exact: true }).count(), unblockBtn: await cp.getByRole('button', { name: 'Unblock conversation', exact: true }).count(), line: ((await body(cp)).match(/[^\n]*block[^\n]*/gi) || []).slice(0, 3).join(' | ') };
  await cp.getByRole('button', { name: 'Unblock conversation', exact: true }).first().scrollIntoViewIfNeeded(); await snap(cp, 'parent-messages-V4-S-38', '01-coach-blocked');
  notes.whileBlocked = {
    coachSend: (await api('POST', '/rest/v1/rpc/send_family_message', { target_link: linkA, body_in: 'Q43 coach while blocked' }, tC)),
    parentSend: (await api('POST', '/rest/v1/rpc/send_family_message', { target_link: linkA, body_in: 'Q43 parent while blocked' }, tA)),
    parentUnblock: (await api('POST', '/rest/v1/rpc/unblock_family_thread', { target_link: linkA }, tA)),
    coach2Unblock: (await api('POST', '/rest/v1/rpc/unblock_family_thread', { target_link: linkA }, tC2)),
  };
  notes.storedWhileBlocked = (await msgCount()) - n0;
  await pa.reload(); await pa.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await pa.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await pa.waitForTimeout(3000);
  notes.parentViewBlocked = { composer: await pa.getByLabel('Message', { exact: true }).count(), unblockBtn: await pa.getByRole('button', { name: 'Unblock conversation', exact: true }).count(), line: ((await body(pa)).match(/[^\n]*block[^\n]*/gi) || []).slice(0, 3).join(' | ') };
  const mm = pa.getByText(/Messages with/).first(); if (await mm.count()) await mm.scrollIntoViewIfNeeded(); await snap(pa, 'parent-messages-V4-S-38', '02-parent-sees-blocked');
  await cp.getByRole('button', { name: 'Unblock conversation', exact: true }).first().click(); await cp.waitForTimeout(3000);
  notes.afterUnblock = { composer: await cp.getByLabel('Message', { exact: true }).count() };
  await snap(cp, 'parent-messages-V4-S-38', '03-coach-unblocked');
  // report (UI, double-click), then the same key again via API is not possible without the key: count report rows visible to each role
  await cp.getByRole('button', { name: 'Report conversation', exact: true }).first().click(); await cp.waitForTimeout(500);
  await cp.getByLabel('Reason for report', { exact: true }).fill('Q43 fictional coach report; please ignore');
  const reportCalls = []; cp.on('request', r => { if (r.url().includes('submit_family_thread_report')) reportCalls.push(r.postData()); });
  await cp.getByRole('button', { name: 'Send report', exact: true }).dblclick(); await cp.waitForTimeout(4500);
  notes.report = { statuses: (await cp.getByRole('status').allInnerTexts()).join(' / ').slice(0, 300), alerts: (await cp.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200), calls: reportCalls.length, sameKey: new Set(reportCalls.map(x => JSON.parse(x).request_key_in)).size === 1 };
  await snap(cp, 'parent-messages-V4-S-38', '04-coach-report-reference');
  if (reportCalls[0]) { const b = JSON.parse(reportCalls[0]); const again = await api('POST', '/rest/v1/rpc/submit_family_thread_report', b, tC); notes.report.replaySameKey = `${again.status} ${again.text.slice(0, 200)}`; }
  notes.reportReadable = {};
  for (const [who, t] of [['coach', tC], ['coach2', tC2], ['parentA', tA], ['anon', null]]) {
    for (const tbl of ['family_thread_reports', 'message_reports', 'support_reports']) { const r = await api('GET', `/rest/v1/${tbl}?select=*`, null, t); notes.reportReadable[`${who}:${tbl}`] = `${r.status} ${r.text.slice(0, 100)}`; }
  }
  // SC-003 parent side: blank, 1000, 1001
  const box = pa.getByLabel('Message', { exact: true }).first();
  await pa.reload(); await pa.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await pa.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await pa.waitForTimeout(3000);
  let sends = 0; pa.on('request', r => { if (r.url().includes('send_family_message')) sends++; });
  await box.scrollIntoViewIfNeeded(); await box.fill('   '); await pa.getByRole('button', { name: 'Send message', exact: true }).first().click(); await pa.waitForTimeout(1500);
  notes.sc003_blank = { alerts: (await pa.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 150), sends };
  await snap(pa, 'parent-messages-SC-003', '01-blank');
  await box.fill('y'.repeat(1001)); notes.sc003_1001_len = (await box.inputValue()).length;
  await snap(pa, 'parent-messages-SC-003', '02-1001-typed');
  const s1 = sends; await box.fill('Q43 ' + 'x'.repeat(996)); await pa.getByRole('button', { name: 'Send message', exact: true }).first().click(); await pa.waitForTimeout(4000);
  notes.sc003_1000 = { sends: sends - s1, alerts: (await pa.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 150), stored: (await api('GET', `/rest/v1/family_messages?select=body&link_id=eq.${linkA}&body=like.Q43%20xxx*`, null, tA)).text.length > 5 };
  await snap(pa, 'parent-messages-SC-003', '03-1000-sent');
  // SC-004 / prd X-195: others cannot read or send on A's thread
  const PB = await open({ browser: C.browser }); await login(PB.page, 'parentB'); const tB = PB.page.__token;
  notes.sc004 = {};
  for (const [who, t] of [['parentB', tB], ['coach2', tC2], ['anon', null]]) {
    notes.sc004[who + ':read'] = (await api('GET', `/rest/v1/family_messages?select=body&link_id=eq.${linkA}`, null, t)).text.slice(0, 80);
    const s = await api('POST', '/rest/v1/rpc/send_family_message', { target_link: linkA, body_in: 'Q43 probe' }, t); notes.sc004[who + ':send'] = `${s.status} ${s.text.slice(0, 80)}`;
  }
  notes.sc004.bThreadMentionsMira = /Mira/.test(await body(PB.page));
  const bm = PB.page.getByText(/Messages with/).first(); if (await bm.count()) await bm.scrollIntoViewIfNeeded();
  await snap(PB.page, 'parent-messages-SC-004', '01-parentB-thread-only-own');
  await snap(PB.page, 'parent-prd-trace-X-195', '01-parentB-thread-only-own');
  // Revoke: coach disconnects Kabir's parent access; parent B reloads
  await profile(cp, 'Kabir Test');
  const dis = cp.getByRole('button', { name: /Disconnect Parent access/ }).first(); await dis.scrollIntoViewIfNeeded(); await dis.click(); await cp.waitForTimeout(1500);
  const conf = cp.getByRole('button', { name: /Disconnect now|Confirm/ }).first(); if (await conf.count()) { const ck = cp.getByRole('checkbox').filter({ hasText: /isconnect/ }).first(); if (await ck.count()) await ck.click(); await conf.click(); }
  await cp.waitForTimeout(4000);
  notes.revokeCoach = ((await body(cp)).match(/Parent connection[\s\S]{0,250}/) || [''])[0].replace(/\n/g, ' | ');
  await snap(cp, 'core-parent-identity-X-034', '01-coach-disconnected');
  await PB.page.reload(); await PB.page.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await PB.page.waitForTimeout(4000);
  const bt = await body(PB.page);
  notes.revokeParent = { attendance: /Coach recorded/.test(bt), feedback: /Kabir Test shaped/.test(bt), thread: /Messages with/.test(bt), composer: await PB.page.getByLabel('Message', { exact: true }).count(), signals: /Tell your coach in one tap/.test(bt) };
  await snap(PB.page, 'core-parent-identity-X-034', '02-parentB-after-reload', true);
  await snap(PB.page, 'parent-prd-trace-X-199', '01-parentB-after-revoke', true);
  notes.revokeApi = {
    att: (await api('POST', '/rest/v1/rpc/get_parent_attendance_sessions', { target_child: kabir, target_day: '2026-12-06', after_start: null, after_id: null }, tB)).text.slice(0, 80),
    feed: (await api('GET', '/rest/v1/parent_feedback_feed?select=id', null, tB)).text.slice(0, 80),
    msgs: (await api('GET', `/rest/v1/family_messages?select=id&link_id=eq.${linkB}`, null, tB)).text.slice(0, 80),
    send: (s => `${s.status} ${s.text.slice(0, 100)}`)(await api('POST', '/rest/v1/rpc/send_family_message', { target_link: linkB, body_in: 'Q43 after revoke' }, tB)),
    signals: (await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, tB)).text.slice(0, 80),
  };
} catch (e) { notes.err = String(e).slice(0, 400); console.log(await body(cp)); await snap(cp, 'Q43-MSG', '99-fail'); }
for (const k of Object.keys(notes.whileBlocked || {})) notes.whileBlocked[k] = `${notes.whileBlocked[k].status} ${notes.whileBlocked[k].text.slice(0, 120)}`;
save('diag-11-messages-revoke.json', { notes, diag: C.diag }); console.log(JSON.stringify(notes, null, 1)); await C.browser.close();
