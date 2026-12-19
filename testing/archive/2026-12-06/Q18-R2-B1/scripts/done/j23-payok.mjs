import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const amt = page.getByLabel('Amount received (₹)');
  if (!(await amt.count())) { await page.getByRole('button', { name: 'Record manual payment' }).click(); await page.waitForTimeout(1500); }
  await amt.fill('500'); await page.getByLabel('Received date (YYYY-MM-DD)').fill('2026-12-06');
  await page.getByRole('button', { name: 'Review manual payment' }).click(); await page.waitForTimeout(2000);
  R.review = await L.controls(page); await L.shot(page, 'core-fees-X-042--review');
  const conf = page.getByRole('button', { name: /Confirm/ }).first();
  const t = Date.now(); await conf.dblclick(); await page.waitForTimeout(7000); R.ms = Date.now() - t;
  R.after = (await L.text(page)).slice(0, 2000); R.c = await L.controls(page); await L.shot(page, 'core-fees-X-042--after-double', true);
  return R;
};
