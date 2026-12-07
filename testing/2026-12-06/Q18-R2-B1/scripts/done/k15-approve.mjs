export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await page.getByText('Approve', { exact: true }).last().dblclick(); await page.waitForTimeout(6000);
  const t2 = await L.text(page); const j = t2.indexOf('Ria Test'); R.after = t2.slice(0, 120) + ' ... ' + t2.slice(j, j + 1100);
  await L.shot(page, 'coach-w1-families-SC-013--approved', true);
  const all = page.getByText('‹ All families'); if (await all.count()) { await all.first().click(); await page.waitForTimeout(3500); }
  R.fam = (await L.text(page)).slice(0, 1000); await L.shot(page, 'coach-w1-families-SC-014--families-connected', true);
  return R;
};
