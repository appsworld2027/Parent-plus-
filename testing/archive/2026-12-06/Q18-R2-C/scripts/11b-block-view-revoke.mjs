// 11b: parent's view while the coach has blocked (waits for the thread to load), unblock restores both composers; then revoke Kabir (X-034, X-199).
import { open, save, snap, body, login, api, load } from './lib.mjs';
const ids = load('ids.json'); const linkB = ids.parentB.conn[0].id, kabir = ids.parentB.children[0].id;
const notes = {};
const C = await open(); const cp = C.page; await login(cp, 'coach');
const PA = await open({ browser: C.browser }); const pa = PA.page; await login(pa, 'parentA');
const PB = await open({ browser: C.browser }); await login(PB.page, 'parentB'); const tB = PB.page.__token;
async function profile(page, student) { await page.getByRole('tab', { name: 'Students', exact: true }).click(); const bk = page.getByRole('button', { name: 'Back to students', exact: true }); if (await bk.count()) await bk.click(); await page.getByRole('button', { name: 'View profile for ' + student, exact: true }).click(); await page.getByText(/Parent connection/).first().waitFor({ timeout: 30000 }); await page.waitForTimeout(2500); }
const paMira = async () => { await pa.reload(); await pa.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await pa.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await pa.getByText(/Messages with/).first().waitFor(); await pa.waitForFunction(() => !document.body.innerText.includes('Loading…'), null, { timeout: 30000 }).catch(() => {}); await pa.waitForTimeout(2000); };
try {
  await profile(cp, 'Mira Test');
  await cp.getByRole('button', { name: 'Block conversation', exact: true }).first().click(); await cp.waitForTimeout(500);
  await cp.getByRole('button', { name: 'Confirm block', exact: true }).click(); await cp.waitForTimeout(3000);
  await paMira();
  notes.parentViewBlocked = { composer: await pa.getByLabel('Message', { exact: true }).count(), unblockBtn: await pa.getByRole('button', { name: 'Unblock conversation', exact: true }).count(), lines: ((await body(pa)).match(/Messages with[\s\S]{0,400}/) || [''])[0].replace(/\n/g, ' | ') };
  await pa.getByText(/Messages with/).first().scrollIntoViewIfNeeded(); await snap(pa, 'parent-messages-V4-S-38', '05-parent-view-while-blocked');
  await cp.getByRole('button', { name: 'Unblock conversation', exact: true }).first().click(); await cp.waitForTimeout(3000);
  await profile(cp, 'Mira Test'); notes.coachComposerAfterUnblock = await cp.getByLabel('Message', { exact: true }).count();
  await paMira(); notes.parentComposerAfterUnblock = await pa.getByLabel('Message', { exact: true }).count();
  await pa.getByText(/Messages with/).first().scrollIntoViewIfNeeded(); await snap(pa, 'parent-messages-V4-S-38', '06-parent-after-unblock');
  
  await profile(cp, 'Kabir Test');
  const dis = cp.getByRole('button', { name: /Disconnect Parent access/ }).first(); await dis.scrollIntoViewIfNeeded(); await dis.click(); await cp.waitForTimeout(1500);
  notes.disconnectUi = ((await body(cp)).match(/[^\n]*(isconnect)[^\n]*/g) || []).slice(0, 6).join(' | ');
  const conf = cp.getByRole('button', { name: /Disconnect now|Confirm/ }).first(); if (await conf.count()) await conf.click();
  await cp.waitForTimeout(4000);
  notes.revokeCoach = ((await body(cp)).match(/Parent connection[\s\S]{0,250}/) || [''])[0].replace(/\n/g, ' | ');
  await cp.getByText(/Parent connection/).first().scrollIntoViewIfNeeded(); await snap(cp, 'core-parent-identity-X-034', '01-coach-disconnected');
  await PB.page.reload(); await PB.page.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await PB.page.waitForTimeout(5000);
  const bt = await body(PB.page);
  notes.revokeParent = { attendance: /Coach recorded/.test(bt), feedback: /Kabir Test shaped/.test(bt), thread: /Messages with/.test(bt), composer: await PB.page.getByLabel('Message', { exact: true }).count(), signals: /Tell your coach in one tap/.test(bt), banner: /new update/.test(bt) };
  await snap(PB.page, 'core-parent-identity-X-034', '02-parentB-after-reload', true);
  await snap(PB.page, 'parent-prd-trace-X-199', '01-parentB-after-revoke', true);
  notes.revokeApi = {
    att: (await api('POST', '/rest/v1/rpc/get_parent_attendance_sessions', { target_child: kabir, target_day: '2026-12-06', after_start: null, after_id: null }, tB)).text.slice(0, 80),
    feed: (await api('GET', '/rest/v1/parent_feedback_feed?select=id', null, tB)).text.slice(0, 80),
    msgs: (await api('GET', `/rest/v1/family_messages?select=id&link_id=eq.${linkB}`, null, tB)).text.slice(0, 80),
    send: (s => `${s.status} ${s.text.slice(0, 100)}`)(await api('POST', '/rest/v1/rpc/send_family_message', { target_link: linkB, body_in: 'Q43 after revoke' }, tB)),
    signals: (await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, tB)).text.slice(0, 80),
  };
} catch (e) { notes.err = String(e).slice(0, 400); console.log((await body(cp)).slice(0, 1500)); await snap(cp, 'Q43-MSG', '98-fail'); }
save('diag-11b.json', { notes, diag: C.diag }); console.log(JSON.stringify(notes, null, 1)); await C.browser.close();
