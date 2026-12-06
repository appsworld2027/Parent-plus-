// 11c: revoke parent B's link (parent disconnects in Explore; the coach Profile offered no Disconnect control for Kabir), then reload (X-034, X-199).
import { open, save, snap, body, login, api, load, ACADEMY } from './lib.mjs';
const ids = load('ids.json'); const linkB = ids.parentB.conn[0].id, kabir = ids.parentB.children[0].id;
const notes = {};
const PB = await open(); const page = PB.page; await login(page, 'parentB'); const tB = page.__token;
try {
  const b0 = await body(page); notes.before = { attendance: /Coach recorded/.test(b0), feedback: /Kabir Test shaped/.test(b0), thread: /Messages with/.test(b0) };
  await snap(page, 'core-parent-identity-X-034', '00-parentB-before-revoke', true);
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: `Disconnect ${ACADEMY}`, exact: true }).click(); await page.waitForTimeout(1000);
  await page.getByRole('checkbox', { name: 'Disconnect this coach connection', exact: true }).click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Confirm disconnect coach', exact: true }).click(); await page.waitForTimeout(5000);
  notes.status = (await page.getByRole('status').allInnerTexts()).join(' / ').slice(0, 200);
  await snap(page, 'core-parent-identity-X-034', '01-disconnected');
  await page.reload(); await page.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await page.waitForTimeout(5000);
  const bt = await body(page);
  notes.after = { attendance: /Coach recorded/.test(bt), feedback: /Kabir Test shaped/.test(bt), thread: /Messages with/.test(bt), composer: await page.getByLabel('Message', { exact: true }).count(), signals: /Tell your coach in one tap/.test(bt), banner: /new update/.test(bt) };
  await snap(page, 'core-parent-identity-X-034', '02-after-reload', true); await snap(page, 'parent-prd-trace-X-199', '01-after-revoke-reload', true);
  notes.api = {
    att: (await api('POST', '/rest/v1/rpc/get_parent_attendance_sessions', { target_child: kabir, target_day: '2026-12-06', after_start: null, after_id: null }, tB)).text.slice(0, 80),
    feed: (await api('GET', '/rest/v1/parent_feedback_feed?select=id', null, tB)).text.slice(0, 80),
    msgs: (await api('GET', `/rest/v1/family_messages?select=id&link_id=eq.${linkB}`, null, tB)).text.slice(0, 80),
    send: (s => `${s.status} ${s.text.slice(0, 100)}`)(await api('POST', '/rest/v1/rpc/send_family_message', { target_link: linkB, body_in: 'Q43 after revoke' }, tB)),
    signals: (await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, tB)).text.slice(0, 80),
  };
} catch (e) { notes.err = String(e).slice(0, 300); console.log((await body(page)).slice(0, 1200)); }
save('diag-11c-revoke.json', { notes, diag: PB.diag }); console.log(JSON.stringify(notes, null, 1)); await PB.browser.close();
