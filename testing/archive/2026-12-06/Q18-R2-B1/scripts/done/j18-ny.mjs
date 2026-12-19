import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.go(page, L, 'Today'); await page.waitForTimeout(3000);
  const item = page.getByRole('button', { name: /fees? overdue/ });
  R.itemCount = await item.count(); R.itemName = await item.first().getAttribute('aria-label').catch(() => null);
  await item.first().click(); await page.waitForTimeout(5000);
  R.chips = await page.getByRole('button').evaluateAll(es => es.filter(e => /^(Nov|Dec|Jan|All|Overdue · all months|Due|Paid|Voided)$/.test(e.innerText.trim())).map(e => [e.innerText.trim(), e.getAttribute('aria-pressed'), e.getAttribute('aria-selected'), e.getAttribute('aria-checked')]));
  R.after = (await L.text(page)).slice(0, 700); await L.shot(page, 'needs-you-fees-overdue-X-002--after-tap', true);
  await page.getByRole('button', { name: 'Overdue · all months' }).click(); await page.waitForTimeout(3500);
  R.overdue = (await L.text(page)).slice(0, 900); await L.shot(page, 'fees-v3-parity-Q7-012--overdue-filter', true);
  return R;
};
