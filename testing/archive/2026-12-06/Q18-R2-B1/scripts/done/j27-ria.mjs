import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.go(page, L, 'Students');
  await page.getByLabel('Search students').fill('Ria Test'); await page.getByRole('button', { name: 'Search', exact: true }).click(); await page.waitForTimeout(2000);
  await page.getByText('Ria Test', { exact: true }).first().click(); await page.waitForTimeout(3000);
  R.detail = (await L.text(page)).slice(100, 2500); R.c = await L.controls(page); await L.shot(page, 'leave-one-batch-X-001--student-detail', true);
  return R;
};
