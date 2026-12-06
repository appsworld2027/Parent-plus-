import { shot, controls } from './lib.mjs'; import { toBatch, sect } from './lib2.mjs';
const A = await toBatch(); const B = await toBatch();
await Promise.all([A.page.getByRole('button', { name: 'Accept Aarav' }).click(), B.page.getByRole('button', { name: 'Accept Ishita Test' }).click()]);
await A.page.waitForTimeout(5000);
console.log('TAB-A', await sect(A.page, 'Trial requests |', 1200)); await shot(A.page, 'Q24-TR', '30-two-tabs-accept-A');
console.log('TAB-B', await sect(B.page, 'Trial requests |', 1200)); await shot(B.page, 'Q24-TR', '31-two-tabs-accept-B');
await A.browser.close(); await B.browser.close();
