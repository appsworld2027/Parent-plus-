// Q21: coach creates parent invitations; parent A first tries B's code (must be refused), then each parent claims own; coach approves.
import { open, snap, BASE, save } from './lib.mjs';
import { EM, STATE, signinVia, dump, ACADEMY, login } from './common.mjs';
import fs from 'node:fs';
const notes = [], T = {};
const coach = await open();
const cp = coach.page;
async function invite(student, who) {
  await cp.getByRole('tab', { name: 'Students', exact: true }).click();
  await cp.getByRole('button', { name: 'View profile for ' + student, exact: true }).click();
  await cp.getByLabel('Invitation guardian email', { exact: true }).fill(EM(who));
  await cp.getByRole('checkbox', { name: 'I checked the intended guardian email', exact: true }).click();
  await cp.getByRole('button', { name: 'Create Parent invitation', exact: true }).click();
  const code = cp.getByLabel('Parent invitation code', { exact: true });
  await code.waitFor({ timeout: 30000 });
  const v = (await code.innerText()).trim();
  await snap(cp, 'core-parent-identity-X-001', `01-coach-invite-${who}`);
  await cp.getByRole('button', { name: 'Back to students', exact: true }).click().catch(() => {});
  return v;
}
const codes = {};
try {
  await login(cp, BASE, 'coach');
  codes.A = await invite('Mira Test', 'parentA');
  codes.B = await invite('Kabir Test', 'parentB');
  fs.writeFileSync(new URL('../.codes.json', import.meta.url), JSON.stringify(codes));
  notes.push('codes created, format 64hex: ' + [codes.A, codes.B].every(c => /^[0-9a-f]{64}$/.test(c)));
} catch (e) { notes.push('coach invite ERR ' + String(e).slice(0, 300)); await dump(cp, 'coach fail'); }

async function claim(who, child, code, tag, expectOk) {
  const p = await open();
  const page = p.page;
  await login(page, BASE, who);
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await page.getByRole('button', { name: 'Connect a coach', exact: true }).click();
  await page.getByLabel('Child receiving this feedback', { exact: true }).selectOption({ label: child });
  await page.getByLabel('Coach invitation code', { exact: true }).fill(code);
  await page.getByRole('button', { name: 'Review coach invitation', exact: true }).click();
  await page.waitForTimeout(5000);
  const body = await page.locator('body').innerText();
  const alerts = await page.getByRole('alert').allInnerTexts();
  notes.push(`${tag}: alerts=${JSON.stringify(alerts)} sawAcademy=${body.includes(ACADEMY)} sawOtherChild=${/Kabir Test|Mira Test/.test(body.replace(child, ''))}`);
  await snap(page, tag, '01-review');
  if (expectOk) {
    await page.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).click();
    await page.getByRole('button', { name: 'Request coach approval', exact: true }).click();
    await page.getByText(/Connection request sent\./).waitFor({ timeout: 30000 });
    await page.getByRole('tab', { name: 'Parent Home', exact: true }).click();
    await page.getByText('Waiting for coach approval', { exact: true }).waitFor({ timeout: 30000 });
    await snap(page, tag, '02-waiting-approval');
  }
  save(`diag-03-${tag}.json`, p.diag);
  await p.browser.close();
}
try { await claim('parentA', 'Mira Test', codes.B, 'core-parent-identity-X-013', false); } catch (e) { notes.push('A-with-B-code ERR ' + String(e).slice(0, 200)); }
try { await claim('parentA', 'Mira Test', codes.A, 'core-parent-identity-X-002', true); } catch (e) { notes.push('A claim ERR ' + String(e).slice(0, 200)); }
try { await claim('parentB', 'Kabir Test', codes.B, 'core-parent-identity-X-002B', true); } catch (e) { notes.push('B claim ERR ' + String(e).slice(0, 200)); }

// coach approves both
for (const student of ['Mira Test', 'Kabir Test']) {
  try {
    await cp.reload(); await cp.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 });
    await cp.getByRole('tab', { name: 'Students', exact: true }).click();
    await cp.getByRole('button', { name: 'View profile for ' + student, exact: true }).click();
    await cp.getByText('Coach student: ' + student, { exact: true }).waitFor({ timeout: 30000 });
    await snap(cp, 'core-parent-identity-X-002', `03-coach-pending-${student.split(' ')[0]}`);
    await cp.getByRole('checkbox', { name: 'I verified the guardian and child match for ' + student, exact: true }).click();
    const btn = cp.getByRole('button', { name: 'Approve Parent connection for ' + student, exact: true });
    await btn.click(); 
    await cp.getByText('Connection approved. Previously shared feedback is now available to this parent.', { exact: true }).waitFor({ timeout: 30000 });
    notes.push('approved ' + student);
    await snap(cp, 'core-parent-identity-X-002', `04-coach-approved-${student.split(' ')[0]}`);
  } catch (e) { notes.push('approve ERR ' + student + String(e).slice(0, 200)); await dump(cp, 'approve fail'); }
}
save('diag-03-coach.json', { notes, diag: coach.diag });
await coach.browser.close();
console.log(notes);
