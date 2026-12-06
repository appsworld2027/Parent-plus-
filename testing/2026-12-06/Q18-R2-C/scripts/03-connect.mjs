// Coach issues invitations; parents claim; coach approves.
// Mira: approve double-clicked (identity X-016). Ravi: first approval with a forced 503, then retry (identity X-018). Kabir: normal.
import { open, snap, save, body, login, EM } from './lib.mjs';
const notes = [];
const coach = await open(); const cp = coach.page;
async function invite(student, who) {
  await cp.getByRole('tab', { name: 'Students', exact: true }).click();
  await cp.getByRole('button', { name: 'View profile for ' + student, exact: true }).click();
  await cp.getByLabel('Invitation guardian email', { exact: true }).fill(EM(who));
  await cp.getByRole('checkbox', { name: 'I checked the intended guardian email', exact: true }).click();
  await cp.getByRole('button', { name: 'Create Parent invitation', exact: true }).click();
  const code = cp.getByLabel('Parent invitation code', { exact: true });
  await code.waitFor({ timeout: 30000 });
  const v = (await code.innerText()).trim();
  await cp.getByRole('button', { name: 'Back to students', exact: true }).click().catch(() => {});
  return v;
}
const codes = {};
await login(cp, 'coach');
for (const [s, w] of [['Mira Test', 'parentA'], ['Ravi Nair', 'parentA'], ['Kabir Test', 'parentB']]) {
  try { codes[s] = await invite(s, w); } catch (e) { notes.push('invite ERR ' + s + String(e).slice(0, 200)); console.log(await body(cp)); }
}
notes.push('codes: ' + Object.keys(codes).join(','));
async function claim(who, pairs) {
  const p = await open(); const page = p.page;
  await login(page, who);
  for (const [child, code] of pairs) {
    try {
      await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
      await page.getByRole('button', { name: 'Connect a coach', exact: true }).click();
      await page.getByLabel('Child receiving this feedback', { exact: true }).selectOption({ label: child });
      await page.getByLabel('Coach invitation code', { exact: true }).fill(code);
      await page.getByRole('button', { name: 'Review coach invitation', exact: true }).click();
      await page.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).click();
      await page.getByRole('button', { name: 'Request coach approval', exact: true }).click();
      await page.getByText(/Connection request sent\./).waitFor({ timeout: 30000 });
      notes.push(`${who} requested ${child}`);
    } catch (e) { notes.push(`claim ERR ${who} ${child} ` + String(e).slice(0, 200)); console.log(await body(page)); }
  }
  save(`diag-03-${who}.json`, p.diag); await p.browser.close();
}
await claim('parentA', [['Mira Test', codes['Mira Test']], ['Ravi Nair', codes['Ravi Nair']]]);
await claim('parentB', [['Kabir Test', codes['Kabir Test']]]);
async function openProfile(student) {
  await cp.reload(); await cp.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 });
  await cp.getByRole('tab', { name: 'Students', exact: true }).click();
  await cp.getByRole('button', { name: 'View profile for ' + student, exact: true }).click();
  await cp.getByText('Coach student: ' + student, { exact: true }).waitFor({ timeout: 30000 });
  await cp.getByRole('checkbox', { name: 'I verified the guardian and child match for ' + student, exact: true }).click();
  return cp.getByRole('button', { name: 'Approve Parent connection for ' + student, exact: true });
}
const OK = 'Connection approved. Previously shared feedback is now available to this parent.';
// Mira: double-click
try {
  let calls = 0; await cp.route('**/rest/v1/rpc/review_parent_connection_request', r => { calls++; r.continue(); });
  const btn = await openProfile('Mira Test');
  await btn.scrollIntoViewIfNeeded();
  await snap(cp, 'core-parent-identity-X-016', '01-before-double-click');
  await btn.dblclick();
  await cp.waitForTimeout(300); await snap(cp, 'core-parent-identity-X-016', '02-progress');
  await cp.getByText(OK, { exact: true }).waitFor({ timeout: 30000 });
  await cp.waitForTimeout(1500);
  const b = await body(cp);
  notes.push(`Mira dblclick: review rpc calls=${calls}; errors=${(b.match(/[^\n]*(error|already|could not|try again)[^\n]*/gi) || []).join(' | ')}`);
  await snap(cp, 'core-parent-identity-X-016', '03-approved-once');
  await cp.unroute('**/rest/v1/rpc/review_parent_connection_request');
} catch (e) { notes.push('Mira approve ERR ' + String(e).slice(0, 200)); console.log(await body(cp)); }
// Ravi: forced 503 then retry
try {
  let forced = 0, calls = 0;
  await cp.route('**/rest/v1/rpc/review_parent_connection_request', r => { calls++; if (forced++ === 0) return r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Service unavailable (QA forced)"}' }); r.continue(); });
  const btn = await openProfile('Ravi Nair');
  await btn.click(); await cp.waitForTimeout(3000);
  const b1 = await body(cp);
  notes.push('Ravi after forced 503: alerts=' + JSON.stringify(await cp.getByRole('alert').allInnerTexts()) + ' claimedOK=' + b1.includes(OK));
  await snap(cp, 'core-parent-identity-X-018', '01-forced-503');
  const chk = cp.getByRole('checkbox', { name: 'I verified the guardian and child match for Ravi Nair', exact: true });
  notes.push('Ravi checkbox still checked after failure: ' + await chk.isChecked().catch(() => 'n/a'));
  if (!(await chk.isChecked().catch(() => true))) await chk.click();
  await cp.getByRole('button', { name: 'Approve Parent connection for Ravi Nair', exact: true }).click();
  await cp.getByText(OK, { exact: true }).waitFor({ timeout: 30000 });
  notes.push('Ravi retry calls total=' + calls);
  await snap(cp, 'core-parent-identity-X-018', '02-retry-approved');
  await cp.unroute('**/rest/v1/rpc/review_parent_connection_request');
} catch (e) { notes.push('Ravi approve ERR ' + String(e).slice(0, 200)); console.log(await body(cp)); await snap(cp, 'core-parent-identity-X-018', '99-fail'); }
try { const btn = await openProfile('Kabir Test'); await btn.click(); await cp.getByText(OK, { exact: true }).waitFor({ timeout: 30000 }); notes.push('Kabir approved'); }
catch (e) { notes.push('Kabir approve ERR ' + String(e).slice(0, 200)); }
save('diag-03-coach.json', { notes, diag: coach.diag });
console.log(notes); await coach.browser.close();
