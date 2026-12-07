import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.go(page, L, 'Students');
  await page.getByText('Batches', { exact: true }).last().click(); await page.waitForTimeout(2500);
  R.batches = await L.text(page); R.c = await L.controls(page); await L.shot(page, 'Q40-batches', true);
  return R;
};
