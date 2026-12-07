import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const R = {}; const pp = accounts.parent.page;
  await pp.getByRole('button', { name: 'Check connection approval' }).click().catch(() => {}); await pp.waitForTimeout(2000);
  await pp.getByRole('button', { name: 'Refresh', exact: true }).first().click().catch(() => {}); await pp.waitForTimeout(4000);
  const t = await L.text(pp); const i = t.indexOf('From coaches'); R.parent = t.slice(i, i + 700); await L.shot(pp, 'coach-w1-families-SC-013--parent-connected', true);
  const page = accounts.coach.page; await page.setViewportSize({ width: 1280, height: 800 });
  await H.go(page, L, 'Fees'); await page.waitForTimeout(2500); await L.shot(page, 'fees-v3-parity-Q7-007--desktop-1280', true);
  await H.go(page, L, 'Students'); await page.waitForTimeout(2000); await L.shot(page, 'core-roster-X-038--desktop-1280', true);
  await page.setViewportSize({ width: 390, height: 844 });
  return R;
};
