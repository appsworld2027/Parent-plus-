// Final evidence: parent B "No class today" (signals SC-002/X-014 zero state), parent A many-classes state, media choices on a second device (prd Q7-001),
// storage probes for P8.1 (prd X-163) as signed-out, parent B and coach2.
import { open, login, snap, body, api, save, ACADEMY, SUPA, KEY } from './lib.mjs';
const N = {};
const B = await open(); await login(B.page, 'parentB'); await B.page.waitForTimeout(3000);
const nc = B.page.getByText('No class today').first(); if (await nc.count()) await nc.scrollIntoViewIfNeeded();
N.bSignals = ((await body(B.page)).match(/[^\n]*\n?No class today[^\n]*\n?[^\n]*/) || [''])[0]; N.bButtons = await B.page.getByRole('button', { name: 'Running late', exact: true }).count();
await snap(B.page, 'parent-quick-signals-SC-002', '01-no-class-today'); await snap(B.page, 'parent-quick-signals-X-014', '01-zero-classes');
const tB = B.page.__token;
const A = await open({ browser: B.browser }); await login(A.page, 'parentA'); await A.page.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await A.page.waitForTimeout(3000);
N.aClassCards = await A.page.getByRole('button', { name: 'Running late', exact: true }).count();
await A.page.getByText(/Today’s class/).first().scrollIntoViewIfNeeded(); await snap(A.page, 'parent-quick-signals-X-014', '02-two-classes');
await A.page.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await A.page.getByRole('button', { name: `Media permissions for ${ACADEMY}`, exact: true }).click(); await A.page.waitForTimeout(2000);
N.mediaChecked = await A.page.getByRole('checkbox').evaluateAll(es => es.map(e => `${e.getAttribute('aria-label')}=${e.getAttribute('aria-checked')}`));
await snap(A.page, 'parent-prd-trace-Q7-001', '01-second-device-media-choices');
const tA = A.page.__token;
const C2 = await open({ browser: B.browser }); await login(C2.page, 'coach2'); const tC2 = C2.page.__token;
N.storage = {};
for (const [who, t] of [['anon', null], ['parentB', tB], ['coach2', tC2]]) for (const bucket of ['class-media', 'coach-photos', 'voice-notes']) {
  const r = await fetch(`${SUPA}/storage/v1/object/list/${bucket}`, { method: 'POST', headers: { apikey: KEY, Authorization: t || `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix: '', limit: 20 }) });
  N.storage[`${who}:${bucket}`] = `${r.status} ${(await r.text()).slice(0, 80)}`;
}
await snap(C2.page, 'parent-prd-trace-X-163', '01-coach2-no-academy1-media', true);
save('diag-15.json', N); console.log(JSON.stringify(N, null, 1)); await B.browser.close();
