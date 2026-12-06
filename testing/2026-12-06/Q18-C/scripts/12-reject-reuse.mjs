// Q21: coach re-invites parent B for Kabir; B claims; coach rejects (wrong child); B sees nothing; B re-uses the same code (refused);
// parent A tries the same code (refused). Invitation codes stay in memory only.
import { open, snap, BASE, save } from './lib.mjs';
import { login, dump, EM } from './common.mjs';
const notes = [];
const c = await open(); const cp = c.page;
let code = '';
try {
  await login(cp, BASE, 'coach');
  await cp.getByRole('tab', { name: /Students/ }).click();
  await cp.getByRole('button', { name: 'View profile for Kabir Test', exact: true }).click();
  await cp.getByLabel('Invitation guardian email', { exact: true }).fill(EM('parentB'));
  await cp.getByRole('checkbox', { name: 'I checked the intended guardian email', exact: true }).click();
  await cp.getByRole('button', { name: 'Create Parent invitation', exact: true }).dblclick();
  await cp.getByLabel('Parent invitation code', { exact: true }).waitFor();
  code = (await cp.getByLabel('Parent invitation code', { exact: true }).innerText()).trim();
  notes.push('new invite created (double click): codes shown=' + await cp.getByLabel('Parent invitation code', { exact: true }).count());
} catch (e) { notes.push('invite ERR ' + String(e).slice(0, 200)); }
async function claim(who, child, tag, confirm) {
  const p = await open(); const page = p.page;
  try {
    await login(page, BASE, who);
    await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
    await page.getByRole('button', { name: 'Connect a coach', exact: true }).click();
    await page.getByLabel('Child receiving this feedback', { exact: true }).selectOption({ label: child });
    await page.getByLabel('Coach invitation code', { exact: true }).fill(code);
    await page.getByRole('button', { name: 'Review coach invitation', exact: true }).click(); await page.waitForTimeout(4000);
    notes.push(`${tag} review alerts: ${(await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200)}`);
    if (confirm) { await page.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).click(); await page.getByRole('button', { name: 'Request coach approval', exact: true }).dblclick(); await page.waitForTimeout(4000); notes.push(`${tag} requested: ${(await page.getByRole('status').allInnerTexts()).join(' / ').slice(0, 150)}`); }
    await snap(page, tag, '01');
  } catch (e) { notes.push(`${tag} ERR ` + String(e).slice(0, 200)); }
  return p;
}
const pb = await claim('parentB', 'Kabir Test', 'core-parent-identity-X-002-reject', true);
try {
  await cp.reload(); await login(cp, BASE, 'coach').catch(() => {});
  await cp.getByRole('tab', { name: /Students/ }).click();
  await cp.getByRole('button', { name: 'View profile for Kabir Test', exact: true }).click(); await cp.waitForTimeout(3000);
  notes.push('pending requests shown: ' + await cp.getByText('Coach student: Kabir Test', { exact: true }).count());
  await cp.getByRole('button', { name: 'Reject Parent connection for Kabir Test', exact: true }).click(); await cp.waitForTimeout(4000);
  notes.push('coach after reject: ' + ((await cp.locator('body').innerText()).match(/Rejected[^\n]*/) || ['?'])[0]);
  await snap(cp, 'core-parent-identity-X-002-reject', '02-coach-rejected');
} catch (e) { notes.push('reject ERR ' + String(e).slice(0, 200)); await dump(cp, 'reject'); }
try {
  await pb.page.reload(); await pb.page.waitForTimeout(6000);
  const b = await pb.page.locator('body').innerText();
  notes.push(`B after reject: note=${b.includes('Q21 fictional note: Kabir')} waiting=${b.includes('Waiting for coach approval')}`);
  await pb.page.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await pb.page.waitForTimeout(1000);
  notes.push('B explore request state: ' + ((await pb.page.locator('body').innerText()).match(/Connection request: \w+/g) || ['none']).join(','));
  await snap(pb.page, 'core-parent-identity-X-002-reject', '03-parent-after-reject');
} catch (e) { notes.push('B after ERR ' + String(e).slice(0, 200)); }
await pb.browser.close();
(await claim('parentB', 'Kabir Test', 'core-parent-identity-X-033', false)).browser.close();
(await claim('parentA', 'Mira Test', 'core-parent-identity-X-033-otherparent', false)).browser.close();
save('diag-12-reject-reuse.json', { notes, coach: c.diag });
for (const n of notes) console.log('-', n);
await c.browser.close();
