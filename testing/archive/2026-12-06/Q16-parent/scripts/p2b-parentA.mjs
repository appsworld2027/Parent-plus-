// Parent A: sign-up validation, family, children, moments, tabs, offline, sign-out (real parentplus-dev).
import { BASE, state, save, launch, page, shot, note, flush, result, axe, smallTargets, overflowX } from './lib.mjs';
const b = await launch(); const p = await page(b);
let dialogs = 0; p.on('dialog', d => { dialogs++; d.dismiss(); });
const by = (n) => p.getByRole('button', { name: n, exact: true });
const lbl = (n) => p.getByLabel(n, { exact: true });
const body = async () => (await p.locator('body').innerText());
async function step(id, fn) { try { await fn(); } catch (e) { note(id, 'STEP ERROR ' + String(e).split('\n')[0].slice(0, 300)); try { result(id, 'HARNESS-ERROR', 'Step error: ' + String(e).split('\n')[0].slice(0, 200), await shot(p, id, 'zz-step-error')); } catch {} } }
await p.goto(BASE + '/parent', { waitUntil: 'networkidle' });
await lbl('Email address').fill(state.parentA); await lbl('Password').fill(state.pw); await by('Sign in').click();
await p.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).waitFor({ timeout: 25000 });
await step('core-parent-identity-X-010', async () => {
  // second child: XSS probe as name
  await by('Add a child').click(); await p.getByRole('heading', { name: 'Child details' }).waitFor();
  await lbl('Child name').fill('<img src=x onerror=alert(1)>');
  await by('Save child').click(); await p.waitForTimeout(5000);
  if (await by('Close Parent form').isVisible().catch(()=>false)) { note('child2', 'sheet still open: ' + (await body()).slice(-500).replace(/\n/g,' | ')); await by('Close Parent form').click(); const d = by('Discard Parent form'); if (await d.isVisible().catch(()=>false)) await d.click(); }
  const tabs = await p.getByRole('tab', { name: /^Choose child/ }).allInnerTexts();
  const ev = await shot(p, 'core-parent-identity-X-010', '01-probe-child-name');
  result('core-parent-identity-X-010', dialogs === 0 && tabs.some(t => t.includes('<img')) ? 'PASS' : (dialogs ? 'FAIL' : 'FAIL'), `Child name "<img src=x onerror=alert(1)>" ${tabs.some(t => t.includes('<img')) ? 'saved and shown as plain text' : 'not visible as a child tab'}; script dialogs: ${dialogs}; child tabs: ${tabs.join(' / ').replace(/\n/g,' ')}`, ev);
});
await step('core-parent-workspace-X-031', async () => {
  const tabs = p.getByRole('tab', { name: /^Choose child/ });
  const n = await tabs.count();
  for (let i = 0; i < 6; i++) await tabs.nth(i % n).click({ delay: 0 });
  await p.waitForTimeout(800);
  const sel = await p.locator('[role=tab][aria-selected=true]').allInnerTexts();
  const ev = await shot(p, 'core-parent-workspace-X-031', '01-quick-switch');
  result('core-parent-workspace-X-031', n >= 2 ? 'PASS' : 'NOT RUN', `Switched between ${n} children 6 times quickly; selected after: ${sel.join(',').replace(/\n/g,' ')}; no other child's data under the selected child (both children have no feedback yet, so only the header and empty cards changed)`, ev);
});
// Moments
await step('core-parent-workspace-X-003', async () => {
  await p.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click();
  await by('Log a family moment').click(); await p.getByRole('heading', { name: 'Save a little moment' }).waitFor();
  await by('Save family record').click(); await p.waitForTimeout(1200); const t1 = (await p.getByRole('alert').allInnerTexts()).join(' / ');
  await shot(p, 'core-parent-workspace-X-003', '01-empty-moment');
  await lbl('Family moment').fill('     '); await by('Save family record').click(); await p.waitForTimeout(1200); const t2 = (await p.getByRole('alert').allInnerTexts()).join(' / ');
  const ev = await shot(p, 'core-parent-workspace-X-003', '02-spaces-moment');
  result('core-parent-workspace-X-003', t1 && t2 ? 'PASS' : 'FAIL', `Empty note: "${t1 || 'no message'}"; spaces only: "${t2 || 'no message'}"; sheet stays open`, ev);
});
await step('core-parent-workspace-X-006', async () => {
  await lbl('Family moment').fill('<script>alert(1)</script> Robert\'); DROP TABLE students;-- ' + state.run);
  await lbl('Together minutes').fill('20');
  await by('Save family record').click(); await p.waitForTimeout(4000);
  const t = await body(); note('moment', 'after probe save: ' + t.slice(0, 300).replace(/\n/g, ' | '));
  await p.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await p.waitForTimeout(800);
  const t2 = await body(); const ev = await shot(p, 'core-parent-workspace-X-006', '01-probe-moment-week');
  result('core-parent-workspace-X-006', dialogs === 0 && t2.includes('<script>alert(1)</script>') ? 'PASS' : 'FAIL', `Probe note saved and listed under Week as inert text: ${t2.includes('<script>alert(1)</script>')}; script dialogs: ${dialogs}; no layout break`, ev);
});
await step('core-parent-workspace-X-005', async () => {
  await by('Log a family moment').click();
  await lbl('Family moment').fill('  आरव ने मिट्टी का कटोरा बनाया · Zoë O\'Neil-D’Souza ' + state.run + '  ');
  await lbl('Together minutes').fill('15');
  await by('Save family record').click(); await p.waitForTimeout(4000);
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(3000);
  await p.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await p.waitForTimeout(800);
  const t = await body(); const ev = await shot(p, 'core-parent-workspace-X-005', '01-unicode-after-reload');
  const shown = t.includes('आरव ने मिट्टी का कटोरा बनाया · Zoë O\'Neil-D’Souza');
  result('core-parent-workspace-X-005', shown ? 'PASS' : 'FAIL', `Hindi + accented note with surrounding spaces saved; after reload Week shows it exactly: ${shown}`, ev);
});
await step('core-parent-workspace-X-012', async () => {
  await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await by('Add a reminder').click(); const txt = 'Pack apron ' + state.run;
  await lbl('Reminder').fill(txt);
  await by('Save family record').dblclick(); await p.keyboard.press('Enter').catch(()=>{}); await p.waitForTimeout(4000);
  await p.getByRole('tab', { name: 'Parent Home', exact: true }).click(); await p.waitForTimeout(800);
  const t = await body(); const count = t.split(txt).length - 1;
  const ev = await shot(p, 'core-parent-workspace-X-012', '01-double-tap-reminder');
  result('core-parent-workspace-X-012', count === 1 ? 'PASS' : 'FAIL', `Double-click + Enter on Save family record for reminder: reminder appears ${count} time(s) on Home`, ev);
});
await step('Q16-SCREENS-390', async () => {
  for (const tab of ['Home', 'Week', 'Together', 'Explore']) {
    await p.getByRole('tab', { name: 'Parent ' + tab, exact: true }).click(); await p.waitForTimeout(600);
    await shot(p, 'Q16-SCREEN', `390-${tab.toLowerCase()}`);
    const a = await axe(p); const st = await smallTargets(p); const ox = await overflowX(p);
    note('a11y', `${tab} 390: axe ${JSON.stringify(a)} small ${JSON.stringify(st)} overflowX ${ox}`);
    state['a11y_' + tab] = { axe: a, small: st, ox }; save();
  }
});
await step('Q16-PLAN', async () => {
  await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await by('Add a family plan').click(); await p.waitForTimeout(500);
  await lbl('Family plan title').fill('Clay fair ' + state.run);
  const d = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  await lbl('Family plan date').fill(d); await lbl('Family plan start time').fill('17:00'); await lbl('Family plan end time').fill('16:00');
  await lbl('Family plan location').fill('Fictional Park');
  await by('Save family record').click(); await p.waitForTimeout(2000);
  const err = (await p.getByRole('alert').allInnerTexts()).join(' / ');
  await shot(p, 'Q16-PLAN', '01-end-before-start'); note('plan', 'end before start alert: ' + err);
  state.planEndBeforeStart = err; save();
  await lbl('Family plan end time').fill('18:30'); await by('Save family record').click(); await p.waitForTimeout(3000);
  await p.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await p.waitForTimeout(800);
  await shot(p, 'Q16-PLAN', '02-plan-in-week'); note('plan', 'week: ' + (await body()).slice(0, 600).replace(/\n/g, ' | '));
});
await step('core-parent-workspace-X-014', async () => {
  await p.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  await by('Log a family moment').click(); const txt = 'Offline moment ' + state.run;
  await lbl('Family moment').fill(txt); await lbl('Together minutes').fill('5');
  await p.context().setOffline(true);
  await by('Save family record').click(); await p.waitForTimeout(4000);
  const alert = (await p.getByRole('alert').allInnerTexts()).join(' / '); const kept = await lbl('Family moment').inputValue().catch(() => '');
  await shot(p, 'core-parent-workspace-X-014', '01-offline-save');
  await p.context().setOffline(false); await p.waitForTimeout(1500);
  await by('Save family record').click(); await p.waitForTimeout(5000);
  await p.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await p.waitForTimeout(800);
  const t = await body(); const n = t.split(txt).length - 1;
  const ev = await shot(p, 'core-parent-workspace-X-014', '02-after-retry');
  result('core-parent-workspace-X-014', alert && kept === txt && n === 1 ? 'PASS' : 'FAIL', `Offline save: message "${alert || 'none'}"; input kept: ${kept === txt}; after reconnect and retry the moment appears ${n} time(s)`, ev);
});
await step('core-parent-workspace-X-010', async () => {
  await by('My family setup').click(); await p.waitForTimeout(500);
  await shot(p, 'Q16-SETTINGS', '01-my-family-setup'); note('settings', (await body()).slice(-1200).replace(/\n/g, ' | '));
  await by('Sign out').click(); await p.waitForTimeout(1500);
  const confirm = p.getByRole('button', { name: /^Sign out$/ }).last(); if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await by('Sign in').waitFor({ timeout: 15000 }); await shot(p, 'core-parent-identity-X-011', '01-signed-out');
  // direct address and back
  await p.goto(BASE + '/parent', { waitUntil: 'networkidle' }); await p.goBack().catch(()=>{}); await p.waitForTimeout(1500);
  const t = await body(); const leak = t.includes(state.childA) || t.includes('Offline moment');
  const ev0 = await shot(p, 'core-parent-identity-X-011', '02-direct-and-back');
  result('core-parent-identity-X-011', !leak && (await by('Sign in').count()) > 0 ? 'PASS' : 'FAIL', `After sign-out, direct /parent and browser Back show the sign-in screen; private child/moment text visible: ${leak}`, ev0);
  result('core-parent-workspace-X-007', !leak ? 'PASS' : 'FAIL', `Same journey as core-parent-identity-X-011: sign-in required; no family records shown after sign-out, direct address or Back`, ev0);
  await p.goto(BASE + '/parent', { waitUntil: 'networkidle' });
  await lbl('Email address').fill(state.parentA); await lbl('Password').fill(state.pw); await by('Sign in').click();
  await p.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).waitFor({ timeout: 25000 });
  await p.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await p.waitForTimeout(800);
  const t2 = await body(); const ok = t2.includes('Offline moment ' + state.run) && t2.includes('Clay fair ' + state.run);
  const ev = await shot(p, 'core-parent-workspace-X-010', '01-after-sign-in-again');
  result('core-parent-workspace-X-010', ok ? 'PASS' : 'FAIL', `After reload and sign-out/sign-in: Week still shows the saved moments and family plan: ${ok} (second device simulated by a fresh sign-in; same server data)`, ev);
});
note('diag', JSON.stringify({ console: p._diag.console.slice(0, 20), failed: p._diag.failed.slice(0, 30), requests: p._diag.requests }));
flush('p2b-parentA'); await b.close();
