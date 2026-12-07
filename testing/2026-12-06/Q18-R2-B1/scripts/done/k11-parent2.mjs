export default async ({ L, accounts }) => {
  const page = accounts.parent.page; const R = {}; const btn = n => page.getByRole('button', { name: n, exact: true }).first();
  await page.getByLabel('Your parent name').fill('Asha Test'); await page.getByLabel('Family name').fill('QA-q40r2c-Family');
  await btn('Create my family workspace').click(); await page.waitForTimeout(7000);
  R.home = (await L.text(page)).slice(0, 900); R.c = await L.controls(page);
  const cc = page.getByRole('button', { name: /Connect a coach/ }); R.ccCount = await cc.count();
  if (R.ccCount) { await cc.first().click(); await page.waitForTimeout(2500); }
  R.connect = (await L.text(page)).slice(0, 1500); R.c2 = await L.controls(page);
  await L.shot(page, 'coach-w1-families-SC-013--parent-connect', true);
  return R;
};
