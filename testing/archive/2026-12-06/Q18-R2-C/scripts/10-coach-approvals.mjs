// Coach-side identity rows: SC-011 (profile with no connected parent), X-020 (session ends before approval),
// X-019 (approval reply lost, retry), X-017 (approve in one tab, reject in another), X-014 (approval kept on reload/new device).
import { open, save, snap, body, login, api, EM, BATCH } from './lib.mjs';
const notes = {};
const C = await open(); const cp = C.page; await login(cp, 'coach');
const OKRE = /Approved|Connected/;
async function profile(page, student) {
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for ' + student, exact: true }).click();
  await page.getByText(/Parent connection/).first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1500);
}
async function addStudent(student, p) {
  await cp.getByRole('tab', { name: 'Students', exact: true }).click();
  await cp.getByRole('button', { name: 'Add a student', exact: true }).click();
  await cp.getByLabel('Student name', { exact: true }).fill(student);
  await cp.getByLabel('Guardian name', { exact: true }).fill(`Q43 ${p}`);
  await cp.getByLabel('Guardian email', { exact: true }).fill(EM(p));
  await cp.getByRole('checkbox', { name: BATCH, exact: true }).click();
  await cp.getByRole('button', { name: 'Save student', exact: true }).click();
  await cp.getByRole('button', { name: 'View profile for ' + student, exact: true }).waitFor({ timeout: 30000 });
}
async function invite(student, who) {
  await profile(cp, student);
  await cp.getByLabel('Invitation guardian email', { exact: true }).fill(EM(who));
  await cp.getByRole('checkbox', { name: 'I checked the intended guardian email', exact: true }).click();
  await cp.getByRole('button', { name: 'Create Parent invitation', exact: true }).click();
  const code = cp.getByLabel('Parent invitation code', { exact: true }); await code.waitFor({ timeout: 30000 });
  const v = (await code.innerText()).trim(); await cp.getByRole('button', { name: 'Back to students', exact: true }).click().catch(() => {}); return v;
}
async function claim(who, child, code) {
  const p = await open({ browser: C.browser }); const page = p.page; await login(page, who);
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await page.getByRole('button', { name: 'Connect a coach', exact: true }).click();
  await page.getByLabel('Child receiving this feedback', { exact: true }).selectOption({ label: child });
  await page.getByLabel('Coach invitation code', { exact: true }).fill(code);
  await page.getByRole('button', { name: 'Review coach invitation', exact: true }).click();
  await page.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).click();
  await page.getByRole('button', { name: 'Request coach approval', exact: true }).click();
  await page.getByText(/Connection request sent\./).waitFor({ timeout: 30000 }); await p.ctx.close();
}
const section = async page => ((await body(page)).match(/Parent connection[\s\S]*?(?=Photo and video consent)/) || [''])[0].replace(/\n/g, ' | ').slice(0, 700);
try {
  if (!process.argv.includes('--skip-setup')) {
    await addStudent('Tara Test', 'parentC'); await addStudent('Asha Retry', 'parentA');
    await profile(cp, 'Tara Test'); const m = cp.getByText(/not connected yet/).first(); if (await m.count()) await m.scrollIntoViewIfNeeded();
    notes.sc011 = { line: ((await body(cp)).match(/[^\n]*not connected yet[^\n]*/) || ['none'])[0], composer: await cp.getByLabel('Message', { exact: true }).count() };
    await snap(cp, 'parent-messages-SC-011', '01-coach-profile-no-parent');
    await cp.getByRole('button', { name: 'Back to students', exact: true }).click().catch(() => {});
    const cT = await invite('Tara Test', 'parentC'), cA = await invite('Asha Retry', 'parentA');
    await claim('parentC', 'Tara Test', cT); await claim('parentA', 'Asha Retry', cA); notes.claims = 'Tara (C) and Asha (A) requested';
  }
  // X-020: session ends (token rejected) while the profile is open, then approve
  await cp.reload(); await cp.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 });
  await profile(cp, 'Asha Retry');
  await cp.getByRole('checkbox', { name: 'I verified the guardian and child match for Asha Retry', exact: true }).click();
  const expire = r => { const h = { ...r.request().headers() }; if (h.authorization && !h.authorization.includes('sb_publishable')) h.authorization = 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJleHAiOjF9.expired'; return r.continue({ headers: h }); };
  await cp.route('**/rest/v1/**', expire);
  await cp.getByRole('button', { name: 'Approve Parent connection for Asha Retry', exact: true }).click(); await cp.waitForTimeout(4000);
  notes.x020 = { alerts: (await cp.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 300), signInShown: await cp.getByLabel('Email address', { exact: true }).count(), section: await section(cp) };
  await snap(cp, 'core-parent-identity-X-020', '01-approve-after-session-ended');
  await cp.unroute('**/rest/v1/**', expire);
  // X-019: lost reply then retry
  await cp.reload(); await cp.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 }).catch(() => {});
  notes.x020_afterReload = await cp.getByLabel('Email address', { exact: true }).count() ? 'sign-in shown after reload' : 'still signed in';
  if (notes.x020_afterReload.startsWith('sign-in')) await login(cp, 'coach');
  await profile(cp, 'Asha Retry'); notes.x020_noPartial = await section(cp);
  await snap(cp, 'core-parent-identity-X-020', '02-no-partial-record');
  await cp.getByRole('checkbox', { name: 'I verified the guardian and child match for Asha Retry', exact: true }).click();
  let lost = 0; const lostH = async r => { if (lost++ === 0) { const resp = await r.fetch(); notes.x019_serverStatus = resp.status(); return r.abort('failed'); } return r.continue(); };
  await cp.route('**/rest/v1/rpc/review_parent_connection_request', lostH);
  await cp.getByRole('button', { name: 'Approve Parent connection for Asha Retry', exact: true }).click(); await cp.waitForTimeout(4000);
  notes.x019_after_lost = { alerts: (await cp.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 300), section: await section(cp) };
  await snap(cp, 'core-parent-identity-X-019', '01-reply-lost');
  await cp.unroute('**/rest/v1/rpc/review_parent_connection_request', lostH);
  const retryBtn = cp.getByRole('button', { name: 'Approve Parent connection for Asha Retry', exact: true });
  if (await retryBtn.count()) { const chk = cp.getByRole('checkbox', { name: 'I verified the guardian and child match for Asha Retry', exact: true }); if (!(await chk.isChecked().catch(() => true))) await chk.click(); await retryBtn.click(); await cp.waitForTimeout(4000); }
  else { const rf = cp.getByRole('button', { name: 'Refresh Parent requests', exact: true }); if (await rf.count()) { await rf.click(); await cp.waitForTimeout(3000); } }
  notes.x019_retry = { alerts: (await cp.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 300), section: await section(cp) };
  await snap(cp, 'core-parent-identity-X-019', '02-after-retry');
  // X-017: two coach tabs on Tara: tab 2 approves, tab 1 (stale) rejects
  const C2 = await open({ browser: C.browser }); const c2 = C2.page; await login(c2, 'coach');
  await cp.reload(); await cp.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 });
  await profile(cp, 'Tara Test'); await profile(c2, 'Tara Test');
  for (const pg of [cp, c2]) await pg.getByRole('checkbox', { name: 'I verified the guardian and child match for Tara Test', exact: true }).click();
  await c2.getByRole('button', { name: 'Approve Parent connection for Tara Test', exact: true }).click(); await c2.waitForTimeout(4000);
  notes.x017_tab2 = await section(c2); await snap(c2, 'core-parent-identity-X-017', '01-tab2-approved');
  const rej = cp.getByRole('button', { name: /Reject Parent connection for Tara Test|Wrong child: reject/ }).first();
  await rej.click(); await cp.waitForTimeout(1500);
  const conf = cp.getByRole('button', { name: /Confirm|Reject/ }).last(); notes.x017_rejectConfirmCount = await conf.count();
  await cp.waitForTimeout(3000);
  notes.x017_tab1 = { alerts: (await cp.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 300), section: await section(cp) };
  await snap(cp, 'core-parent-identity-X-017', '02-tab1-stale-reject');
  await c2.reload(); await c2.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 }); await profile(c2, 'Tara Test');
  notes.x017_final = await section(c2); await snap(c2, 'core-parent-identity-X-017', '03-final-state-after-reload');
  await C2.ctx.close();
  // X-014: approval state on reload, new sign-in and second device (coach + parent)
  const D = await open({ browser: C.browser }); await login(D.page, 'coach'); await profile(D.page, 'Mira Test');
  notes.x014_coach_dev2 = await section(D.page); await snap(D.page, 'core-parent-identity-X-014', '01-coach-second-device-Mira'); await D.ctx.close();
  const PA = await open({ browser: C.browser }); await login(PA.page, 'parentA'); await PA.page.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await PA.page.waitForTimeout(2500);
  notes.x014_parent = ((await body(PA.page)).match(/[^\n]*(Connected|approved|Waiting)[^\n]*/gi) || []).slice(0, 8).join(' | ');
  await snap(PA.page, 'core-parent-identity-X-014', '02-parentA-new-session-explore', true); await PA.ctx.close();
} catch (e) { notes.err = String(e).slice(0, 400); console.log(await body(cp)); await snap(cp, 'Q43-APPROVE', '99-fail'); }
save('diag-10-approvals.json', { notes, diag: C.diag }); console.log(JSON.stringify(notes, null, 1)); await C.browser.close();
