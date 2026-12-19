import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.go(page, L, 'Fees'); await page.waitForTimeout(2000);
  R.fees = await L.text(page); R.c = await L.controls(page); await L.shot(page, 'core-fees-X-028--empty', true);
  await page.getByRole('button', { name: /Fee plan/ }).first().click(); await page.waitForTimeout(3000);
  R.plan = await L.text(page); R.pc = await L.controls(page); await L.shot(page, 'Q40-fee-plan', true);
  return R;
};
