// 14e: Devanagari child name alone; together-minutes stored rows; minutes 1441/-1 and plan dates one by one with page reloads.
import { open, login, snap, body, api, save } from './lib.mjs';
const N = {}; const P = await open(); const p = P.page; await login(p, 'parentC'); await p.waitForTimeout(3000); const t = p.__token;
const al = async () => (await p.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 200);
const fresh = async () => { await p.reload(); await p.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await p.waitForTimeout(2500); };
N.momentsBefore = (await api('GET', '/rest/v1/family_moments?select=note,minutes', null, t)).text;
try {
  await p.getByText('＋ Add child').first().click({ force: true }); await p.getByLabel('Child name', { exact: true }).fill('  आरव शर्मा  ');
  await p.getByRole('button', { name: 'Save child', exact: true }).click({ force: true }); await p.waitForTimeout(4000);
  N.devanagari = { alerts: await al(), status: (await p.getByRole('status').allInnerTexts()).join('/') };
  await fresh(); N.devanagari.stored = (await api('GET', '/rest/v1/family_children?select=name', null, t)).text;
  await snap(p, 'core-parent-identity-X-009', '02-devanagari-after-reload');
} catch (e) { N.devErr = String(e).slice(0, 200); }
for (const v of ['1441', '-1', '0']) {
  try {
    await fresh(); await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click({ force: true }); await p.getByRole('button', { name: 'Save a family memory', exact: true }).click({ force: true });
    await p.getByLabel('Family moment', { exact: true }).fill('Q43 min-check ' + v); await p.getByLabel('Together minutes', { exact: true }).fill(v);
    N['typed' + v] = await p.getByLabel('Together minutes', { exact: true }).inputValue();
    await p.getByRole('button', { name: 'Save family record', exact: true }).click({ force: true }); await p.waitForTimeout(3000);
    N['m' + v] = { alerts: await al(), status: (await p.getByRole('status').allInnerTexts()).join('/').slice(0, 100) };
    await snap(p, 'parent-prd-trace-X-131', `03-minutes-${v}`);
  } catch (e) { N['m' + v + 'err'] = String(e).slice(0, 150); }
}
N.momentsAfter = (await api('GET', '/rest/v1/family_moments?select=note,minutes', null, t)).text;
for (const [k, d, s, e] of [['feb30', '2026-02-30', '10:00', '11:00'], ['same', '2026-12-10', '10:00', '10:00'], ['badtime', '2026-12-10', '25:00', '26:00'], ['late', '2026-12-31', '23:00', '23:59']]) {
  try {
    await fresh(); await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click({ force: true }); await p.getByRole('button', { name: 'Add a family plan', exact: true }).click({ force: true });
    await p.getByLabel('Family plan title', { exact: true }).fill('Q43 plan ' + k); await p.getByLabel('Family plan date', { exact: true }).fill(d);
    await p.getByLabel('Family plan start time', { exact: true }).fill(s); await p.getByLabel('Family plan end time', { exact: true }).fill(e);
    await p.getByRole('button', { name: 'Save family record', exact: true }).click({ force: true }); await p.waitForTimeout(3000);
    N['plan_' + k] = { alerts: await al(), status: (await p.getByRole('status').allInnerTexts()).join('/').slice(0, 100) }; await snap(p, 'parent-prd-trace-X-061', `1-${k}`);
  } catch (e) { N['plan_' + k + 'err'] = String(e).slice(0, 150); }
}
N.events = (await api('GET', '/rest/v1/family_events?select=title,starts_at,ends_at', null, t)).text;
save('diag-14e.json', N); console.log(JSON.stringify(N, null, 1)); await P.browser.close();
