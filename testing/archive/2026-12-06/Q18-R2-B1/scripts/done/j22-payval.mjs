import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  const amt = page.getByLabel('Amount received (₹)'), dt = page.getByLabel('Received date (YYYY-MM-DD)');
  const cases = [['0', '2026-12-06'], ['-100', '2026-12-06'], ['10.999', '2026-12-06'], ['', '2026-12-06'], ['1;DELETE', '2026-12-06'], ['1500.01', '2026-12-06'], ['abc', '2026-12-06'],
    ['500', '2026-13-01'], ['500', '2027-02-29'], ['500', '29-11-2026'], ['500', ''], ['500', '2026-12-31'], ['500', '1999-12-31']];
  for (const [a, d] of cases) {
    await H.clean(page);
    if (!(await amt.count())) { await page.getByRole('button', { name: 'Record manual payment' }).click(); await page.waitForTimeout(1500); }
    await amt.fill(a); await dt.fill(d);
    await page.getByRole('button', { name: 'Review manual payment' }).click(); await page.waitForTimeout(2500);
    const al = await page.getByRole('alert').allInnerTexts().catch(() => []);
    const t = await L.text(page); const i = t.indexOf('Record a receipt');
    const conf = await page.getByRole('button', { name: /Confirm/ }).allInnerTexts();
    R.push({ a, d, typed: await amt.inputValue().catch(() => null), al, conf, seg: t.slice(i, i + 500) });
    if (a === '1500.01') await L.shot(page, 'core-fees-X-014--over-balance');
    if (a === '0') await L.shot(page, 'core-fees-X-009--payment-zero');
    if (d === '2026-12-31') await L.shot(page, 'core-fees-X-029--future-received-date');
    const keep = page.getByRole('button', { name: 'Keep editing' }); if (await keep.count()) { await keep.first().click(); await page.waitForTimeout(800); }
  }
  return R;
};
