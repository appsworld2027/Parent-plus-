import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  const msg = async () => ({ alerts: await page.getByRole('alert').allInnerTexts().catch(() => []), t: (await L.text(page)).replace(/.*Fee plan \| Set how/, 'Set how').slice(0, 700) });
  await page.getByLabel('UPI id').fill('q40test@okfictional'); await page.getByLabel('Name families see').fill('QA Q40 Studio');
  await page.getByRole('button', { name: 'Save payment details' }).click(); await page.waitForTimeout(3500);
  R.push({ id: 'upi', ...(await msg()) }); await H.clean(page);
  await page.getByRole('button', { name: 'Q40 Clay', exact: true }).click(); await page.waitForTimeout(1500);
  const tries = [['-1', '2026-12-01'], ['12.345', '2026-12-01'], ['1,500', '2026-12-01'], ['₹500', '2026-12-01'], ['abc', '2026-12-01'], ['', '2026-12-01'], ['1000000000.00', '2026-12-01'],
    ['1500', '2026-13-01'], ['1500', '2027-02-29'], ['1500', '29-11-2026'], ['1500', ''], ['1500', '1999-12-31'], ['1500', '2101-01-01'], ['1500', '2026-11-01']];
  for (const [a, d] of tries) {
    await page.getByLabel('New monthly fee in rupees').fill(a); await page.getByLabel('Starts on (YYYY-MM-DD)').fill(d);
    const typed = await page.getByLabel('New monthly fee in rupees').inputValue();
    await page.getByRole('button', { name: 'Save new fee' }).click(); await page.waitForTimeout(3000);
    const m = await msg(); R.push({ id: a + ' @ ' + d, typed, ...m });
    if (a === '-1') await L.shot(page, 'core-fees-X-009--amount-neg');
    if (d === '2027-02-29') await L.shot(page, 'core-fees-X-006--date-invalid');
    await H.clean(page);
  }
  await L.shot(page, 'Q40-fee-plan-after', true);
  return R;
};
