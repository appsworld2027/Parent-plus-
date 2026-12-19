// Coach invite -> parent A claims; parent B (other family) tries A's code; coach approves; isolation probes.
import { BASE, state, save, launch, page, shot, note, flush, result } from './lib.mjs';
const b = await launch();
const C = await page(b), A = await page(b), B = await page(b);
const H = (p) => ({ by: n => p.getByRole('button', { name: n, exact: true }), lbl: n => p.getByLabel(n, { exact: true }), body: async () => p.locator('body').innerText() });
async function step(p, id, fn) { try { await fn(); } catch (e) { note(id, 'STEP ERROR ' + String(e).split('\n')[0].slice(0, 300)); try { await shot(p, id, 'zz-step-error'); } catch {} } }
async function signIn(p, url, email, ready) { const h = H(p); await p.goto(BASE + url, { waitUntil: 'networkidle' }); await h.lbl('Email address').fill(email); await h.lbl('Password').fill(state.pw); await h.by('Sign in').click(); await ready.waitFor({ timeout: 30000 }); }
const c = H(C), a = H(A), bb = H(B);
await step(C, 'Q16-COACH-INVITE', async () => {
  await signIn(C, '/', state.coachEmail, C.getByRole('tab', { name: 'Students', exact: true }));
  await C.getByRole('tab', { name: 'Students', exact: true }).click();
  await c.by('View profile for ' + state.student).click();
  await c.lbl('Invitation guardian email').fill(state.parentA);
  await C.getByRole('checkbox', { name: 'I checked the intended guardian email', exact: true }).click();
  await c.by('Create Parent invitation').click();
  const code = c.lbl('Parent invitation code'); await code.waitFor({ timeout: 20000 });
  state.code = (await code.innerText()).trim(); save();
  await shot(C, 'core-parent-identity-X-001', '01-coach-created-invitation');
  note('invite', 'code format ok ' + /^[0-9a-f]{64}$/.test(state.code) + '; ' + (await c.body()).match(/Single use[^\n]*/)?.[0]);
});
await step(A, 'core-parent-identity-X-033', async () => {
  await signIn(A, '/parent', state.parentA, A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }));
  await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click();
  await A.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await a.by('Connect a coach').click();
  await a.lbl('Child receiving this feedback').selectOption({ label: state.childA });
  const altered = state.code.slice(0, 63) + (state.code[63] === '0' ? '1' : '0');
  await a.lbl('Coach invitation code').fill(altered); await a.by('Review coach invitation').click(); await A.waitForTimeout(3000);
  const t1 = (await A.getByRole('alert').allInnerTexts()).join(' / '); const leak1 = (await a.body()).includes(state.academy);
  const ev1 = await shot(A, 'core-parent-identity-X-033', '01-altered-code');
  await a.lbl('Coach invitation code').fill('not-a-code'); await a.by('Review coach invitation').click(); await A.waitForTimeout(2500);
  const t2 = (await A.getByRole('alert').allInnerTexts()).join(' / ');
  await shot(A, 'core-parent-identity-X-033', '02-garbage-code');
  state.x033 = { t1, t2, leak1 }; save();
  note('X-033', `altered: "${t1}" leak=${leak1}; garbage: "${t2}"`);
});
await step(A, 'core-parent-identity-X-001', async () => {
  await a.lbl('Coach invitation code').fill(state.code); await a.by('Review coach invitation').click();
  await A.getByText('Coach student: ' + state.student + ' → Your child: ' + state.childA, { exact: true }).waitFor({ timeout: 20000 });
  await shot(A, 'core-parent-identity-X-001', '02-parent-reviews-invitation');
  await A.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).click();
  await a.by('Request coach approval').click();
  await A.getByText(/Connection request sent\./).first().waitFor({ timeout: 25000 });
  await A.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  await A.getByText('Waiting for coach approval', { exact: true }).waitFor({ timeout: 20000 });
  const ev = await shot(A, 'core-parent-identity-X-001', '03-parent-waiting-approval');
  const errs = A._diag.console.filter(x => x.startsWith('error') || x.startsWith('pageerror'));
  result('core-parent-identity-X-001', errs.length ? 'FAIL' : 'PASS', `Coach issued a single-use invitation (64-hex, 48 h); parent reviewed "${state.student} → ${state.childA}", confirmed and requested approval; Home shows "Waiting for coach approval"; console errors: ${errs.length ? errs.join(';') : 'none'}`, ev);
});
// parent B: new account, family, child; try A's code
await step(B, 'Q16-PARENTB', async () => {
  await B.goto(BASE + '/parent/signup', { waitUntil: 'networkidle' });
  await bb.lbl('Email address').fill(state.parentB); await bb.lbl('Password').fill(state.pw); await bb.lbl('Confirm password').fill(state.pw); await bb.by('Create account').click();
  await bb.lbl('Your parent name').fill('Fictional Rahul ' + state.run, { timeout: 25000 }); await bb.lbl('Family name').fill('Fictional Verma Family ' + state.run);
  await bb.by('Create my family workspace').click(); await bb.by('Add my first child').click({ timeout: 25000 });
  state.childB = 'Fictional Kabir ' + state.run; save();
  await bb.lbl('Child name').fill(state.childB); await bb.by('Save child').click();
  await B.getByRole('tab', { name: 'Choose child ' + state.childB, exact: true }).waitFor({ timeout: 20000 });
});
await step(B, 'core-parent-identity-X-013', async () => {
  await B.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await bb.by('Connect a coach').click();
  await bb.lbl('Child receiving this feedback').selectOption({ label: state.childB });
  await bb.lbl('Coach invitation code').fill(state.code); await bb.by('Review coach invitation').click(); await B.waitForTimeout(3500);
  const t = await bb.body(); const alerts = (await B.getByRole('alert').allInnerTexts()).join(' / ');
  const leaked = t.includes(state.academy) || t.includes(state.student) || t.includes(state.childA);
  const canRequest = await bb.by('Request coach approval').count();
  const ev = await shot(B, 'core-parent-identity-X-013', '01-other-parent-uses-code');
  state.x013 = { alerts, leaked, canRequest }; save();
  result('core-parent-identity-X-013', !leaked && !canRequest ? 'PASS' : 'FAIL', `Parent B (different verified email) entered parent A's invitation: message "${alerts || 'none'}"; academy/student/child A revealed: ${leaked}; request button offered: ${canRequest > 0}`, ev);
});
await step(B, 'core-parent-workspace-Q7-001', async () => {
  await bb.by('Close Parent form').click().catch(() => {}); const d = bb.by('Discard Parent form'); if (await d.isVisible().catch(() => false)) await d.click();
  for (const tab of ['Home', 'Week', 'Explore']) { await B.getByRole('tab', { name: 'Parent ' + tab, exact: true }).click(); await B.waitForTimeout(600); }
  const t = await bb.body(); const leak = ['Anaya', 'Clay fair', 'Offline moment', 'Pack apron', 'Sharma'].filter(x => t.includes(x));
  // API probe with B's own session
  const api = await B.evaluate(async (run) => {
    const key = Object.keys(localStorage).find(k => k.includes('auth-token')); const tok = JSON.parse(localStorage.getItem(key)).access_token;
    const h = { apikey: 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5', Authorization: 'Bearer ' + tok };
    const out = {};
    for (const t of ['families', 'family_children', 'family_moments', 'family_todos', 'family_events', 'parent_connection_requests', 'parent_coach_links', 'students', 'academies', 'invoices']) {
      const r = await fetch(`https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/${t}?select=*`, { headers: h }); const j = await r.text();
      out[t] = `${r.status} rows=${(() => { try { return JSON.parse(j).length; } catch { return '?'; } })()} mentionsA=${j.includes('Anaya') || j.includes('Sharma') || j.includes('Aarav')}`;
    }
    return out;
  }, state.run);
  const ev = await shot(B, 'core-parent-workspace-Q7-001', '01-parentB-explore');
  const apiLeak = Object.values(api).some(v => v.includes('mentionsA=true'));
  state.isoApi = api; save();
  note('iso', JSON.stringify(api));
  result('core-parent-workspace-Q7-001', !leak.length && !apiLeak ? 'PASS' : 'FAIL', `Parent B's Home/Week/Explore show only family B (${state.childB}); family A text found: ${leak.join(',') || 'none'}; REST reads with B's own token: ${JSON.stringify(api)}`, ev);
  result('core-parent-workspace-X-009', !leak.length && !apiLeak ? 'PASS' : 'FAIL', `Parent not linked to child A: UI and direct REST reads of family tables return no family A rows (see core-parent-workspace-Q7-001)`, ev);
});
await step(C, 'core-parent-identity-X-016', async () => {
  await C.reload({ waitUntil: 'networkidle' });
  await C.getByRole('tab', { name: 'Students', exact: true }).click({ timeout: 30000 });
  await c.by('View profile for ' + state.student).click();
  await C.getByText('Coach student: ' + state.student, { exact: true }).waitFor({ timeout: 25000 });
  await shot(C, 'core-parent-identity-X-002', '01-coach-sees-request');
  await C.getByRole('checkbox', { name: 'I verified the guardian and child match for ' + state.student, exact: true }).click();
  const btn = c.by('Approve Parent connection for ' + state.student);
  let rpc = 0; C.on('request', r => { if (r.url().includes('/rpc/') && /approve/i.test(r.url())) rpc++; });
  await btn.dblclick().catch(() => {}); await btn.click({ timeout: 1500 }).catch(() => {});
  await C.getByText('Connection approved. Previously shared feedback is now available to this parent.', { exact: true }).waitFor({ timeout: 25000 });
  const ev = await shot(C, 'core-parent-identity-X-016', '01-double-approve');
  state.approveRpc = rpc; save();
  const sql = await C.evaluate(() => 0);
  result('core-parent-identity-X-016', rpc <= 1 ? 'PASS' : 'FAIL', `Triple tap on "Approve Parent connection": ${rpc} approve RPC call(s) sent; one "Connection approved" result shown`, ev);
});
await step(A, 'core-parent-identity-X-002', async () => {
  await A.reload({ waitUntil: 'networkidle' }); await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 25000 });
  await A.getByText('Your coach is connected', { exact: true }).waitFor({ timeout: 25000 });
  await shot(A, 'core-parent-identity-X-002', '02-parent-home-connected');
  await A.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await A.getByText('Coach’s student record: ' + state.student, { exact: true }).waitFor({ timeout: 20000 });
  const ev = await shot(A, 'core-parent-identity-X-002', '03-parent-explore-connected');
  // B still sees nothing
  await B.reload({ waitUntil: 'networkidle' }); await B.getByRole('tab', { name: 'Parent Explore', exact: true }).click({ timeout: 25000 }); await B.waitForTimeout(800);
  const tb = await bb.body(); await shot(B, 'core-parent-identity-X-002', '04-parentB-still-unlinked');
  result('core-parent-identity-X-002', !tb.includes(state.academy) ? 'PASS' : 'FAIL', `Coach approved; parent A Home shows "Your coach is connected" and Explore lists ${state.academy} with "Coach’s student record: ${state.student}"; parent B (not approved) sees no academy: ${!tb.includes(state.academy)}`, ev);
});
await step(A, 'core-parent-identity-X-033b', async () => {
  // reuse claimed code
  await A.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await a.by('Connect a coach').click();
  await a.lbl('Child receiving this feedback').selectOption({ label: state.childA });
  await a.lbl('Coach invitation code').fill(state.code); await a.by('Review coach invitation').click(); await A.waitForTimeout(3500);
  const al = (await A.getByRole('alert').allInnerTexts()).join(' / '); const canReq = await a.by('Request coach approval').count();
  const ev = await shot(A, 'core-parent-identity-X-033', '03-reused-code');
  const x = state.x033;
  result('core-parent-identity-X-033', !x.leak1 && x.t1 && x.t2 && !canReq ? 'PASS' : 'FAIL', `Altered code: "${x.t1}" (academy revealed: ${x.leak1}); garbage code: "${x.t2}"; reused (already claimed) code: "${al || 'no message'}", request offered: ${canReq > 0}. Expired code not tested (48 h expiry cannot be waited for)`, ev);
  await a.by('Close Parent form').click().catch(() => {}); const d = a.by('Discard Parent form'); if (await d.isVisible().catch(() => false)) await d.click();
});
for (const [n, p] of [['coach', C], ['A', A], ['B', B]]) note('diag-' + n, JSON.stringify({ console: p._diag.console.filter(x => !x.includes('lock')).slice(0, 10), failed: p._diag.failed.slice(0, 15), requests: p._diag.requests }));
flush('p3-link'); await b.close();
