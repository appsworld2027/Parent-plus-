import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.reload(page); await page.waitForTimeout(4000);
  R.today = (await L.text(page)).match(/Needs you.{0,400}/)?.[0]; await L.shot(page, 'needs-you-fees-overdue-X-002--today', true);
  const item = page.getByText(/fees? overdue/).first();
  if (await item.count()) { await item.click(); await page.waitForTimeout(3500); }
  R.fees = (await L.text(page)).slice(0, 1500); await L.shot(page, 'needs-you-fees-overdue-X-002--fees-overdue', true);
  await page.getByText('Kiara Test').first().click(); await page.waitForTimeout(3500);
  R.inv = await L.text(page); R.c = await L.controls(page); await L.shot(page, 'fee-reminders-X-001--overdue-invoice', true);
  return R;
};
