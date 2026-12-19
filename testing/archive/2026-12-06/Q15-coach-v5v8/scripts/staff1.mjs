import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run, accounts } = priv(); const batch = `QA-${run}-Batch`;
const res = {}; const b = await launch(); const p = await page(b);
const st = async () => { const t = await text(p); const i = t.indexOf('Staff and roles'); return t.slice(i, i + 2600).replace(/Thoughtful[\s\S]*/, ''); };
const diff = (a, bb) => bb.split('\n').filter(l => !a.split('\n').includes(l));
const menu = async (row) => { await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); await p.getByRole('button', { name: row, exact: true }).click(); await p.waitForTimeout(2500); };
const tc = async (l) => { if (await l.isDisabled()) return 'DISABLED'; await l.click(); await p.waitForTimeout(2500); return 'clicked'; };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await menu('Staff and roles');
const base = await st();
const se = p.getByLabel('Staff email', { exact: true }), add = p.getByRole('button', { name: 'Add person', exact: true });
for (const [k, v] of [['empty', ''], ['bad', 'not-an-email'], ['script', '<script>@x.test'], ['unknown', `qa-nobody-${run}@example.test`]]) {
  await se.fill(v); res['person-' + k] = [await tc(add), ...diff(base, await st())]; await shot(p, 'coach-w4-business-Q7-001', 'staff-person-' + k);
}
// Valid: existing staff account as Coach with a batch
await se.fill(accounts.staff.email);
const coachRole = p.getByRole('button', { name: 'Coach', exact: true }); if (await coachRole.count()) await coachRole.first().click();
await p.getByRole('checkbox', { name: 'Batch ' + batch }).first().click();
res.personValid = [await tc(add), ...diff(base, await st())];
await shot(p, 'coach-w4-business-SC-011', 'staff-person-added-coach', { full: true });
// assistants
const ae = p.getByLabel('Assistant email', { exact: true }), ad = p.getByLabel('Access days', { exact: true }), aa = p.getByRole('button', { name: 'Add assistant', exact: true });
const base2 = await st();
for (const [k, e, d] of [['bad-email', 'nope', '7'], ['days-0', `qa-nobody-${run}@example.test`, '0'], ['days-neg', `qa-nobody-${run}@example.test`, '-3'], ['days-huge', `qa-nobody-${run}@example.test`, '99999'], ['unknown-user', `qa-nobody-${run}@example.test`, '7']]) {
  await ae.fill(e); await ad.fill(d); res['asst-' + k] = [await tc(aa), ...diff(base2, await st())]; await shot(p, 'coach-w4-business-Q7-002', 'assistant-' + k);
}
// invite link without batch selected then with
const inv = p.getByRole('button', { name: 'Create invite link', exact: true });
res.inviteNoBatch = [await tc(inv), ...diff(base2, await st())]; await shot(p, 'coach-w4-business-Q7-001', 'invite-link-no-batch');
fs.writeFileSync(RUN + '/diagnostics/staff1.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1).replaceAll(accounts.staff.email, '[staff-email]'));
await b.close();
