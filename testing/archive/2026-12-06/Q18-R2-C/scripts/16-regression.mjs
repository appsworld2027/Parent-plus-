// P1.1 regression: Enter in Password signs in (QA-DEF-2206 fixed?), recovery copy (2207), feed load failure does not show the create-family form (2101).
import { open, snap, body, save, BASE, EM, PW } from './lib.mjs';
const N = {}; const P = await open(); const p = P.page;
await p.goto(BASE + '/parent'); await p.getByLabel('Email address', { exact: true }).fill(EM('parentA')); await p.getByLabel('Password', { exact: true }).fill(PW);
await p.getByLabel('Password', { exact: true }).press('Enter');
N.enterSignsIn = await p.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 45000 }).then(() => true).catch(() => false);
await p.waitForTimeout(2500); await snap(p, 'parent-prd-trace-Q7-005', '01-enter-signed-in');
const Q = await open({ browser: P.browser }); const q = Q.page;
await q.route('**/rest/v1/parent_feedback_feed*', r => r.fulfill({ status: 503, body: '{"message":"QA forced"}', contentType: 'application/json' }));
await q.goto(BASE + '/parent'); await q.getByLabel('Email address', { exact: true }).fill(EM('parentA')); await q.getByLabel('Password', { exact: true }).fill(PW); await q.getByRole('button', { name: 'Sign in', exact: true }).click();
await q.waitForTimeout(9000);
N.feedFail = { createFamilyForm: await q.getByLabel('Your parent name', { exact: true }).count(), alerts: (await q.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 250), family: /Mira Test/.test(await body(q)) };
await snap(q, 'parent-prd-trace-Q7-005', '02-feed-failure-no-create-form');
save('diag-16.json', N); console.log(JSON.stringify(N)); await P.browser.close();
