import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const rb = page.getByRole('button', { name: /Retry/ }); R.retryButtons = await rb.allInnerTexts(); if (await rb.count()) { await rb.first().click(); await page.waitForTimeout(8000); }
  R.a = (await L.text(page)).slice(0, 900); await L.shot(page, 'core-fees-X-025--retry-pending');
  await H.go(page, L, 'Fees');
  for (const m of ['Dec', 'Jan']) { await page.getByRole('button', { name: m, exact: true }).click(); await page.waitForTimeout(3000); R[m] = (await L.text(page)).slice(0, 900); await L.shot(page, 'Q40-fees-' + m, true); }
  return R;
};
