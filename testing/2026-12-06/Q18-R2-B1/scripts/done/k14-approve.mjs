import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {}; const btn = n => page.getByRole('button', { name: n, exact: true }).first();
  await H.go(page, L, 'Today');
  await page.getByRole('button', { name: /Open support and diagnostics|Menu/ }).first().click(); await page.waitForTimeout(1000);
  await page.getByText('Families', { exact: true }).first().click(); await page.waitForTimeout(4500);
  R.fam = (await L.text(page)).slice(0, 1200); await L.shot(page, 'coach-w1-families-SC-014--families-pending', true);
  await page.getByText('Ria Test').first().click(); await page.waitForTimeout(3500);
  await btn('Refresh Parent requests').click().catch(() => {}); await page.waitForTimeout(3000);
  const t = await L.text(page); const i = t.indexOf('Parent connections'); R.claim = t.slice(i, i + 900);
  await page.getByText('I verified this guardian and child match').click(); await btn('Approve').dblclick(); await page.waitForTimeout(5000);
  const t2 = await L.text(page); const j = t2.indexOf('Parent connection'); R.after = t2.slice(0, 200) + ' ... ' + t2.slice(j, j + 900);
  await L.shot(page, 'coach-w1-families-SC-013--approved', true);
  return R;
};
