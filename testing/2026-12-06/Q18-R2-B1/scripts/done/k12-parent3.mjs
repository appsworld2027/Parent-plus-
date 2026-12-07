export default async ({ L, accounts }) => {
  const page = accounts.parent.page; const R = {}; const btn = n => page.getByRole('button', { name: n, exact: true }).first();
  await btn('Add my first child').click(); await page.waitForTimeout(2000);
  R.form = await L.controls(page);
  await page.getByLabel('Child name').fill('Ria Test');
  const save = page.getByRole('button', { name: /Save|Add/ }).filter({ hasNotText: 'first' }); R.saveNames = await save.allInnerTexts();
  await save.last().click(); await page.waitForTimeout(5000);
  R.home = (await L.text(page)).slice(0, 1200); R.c = await L.controls(page);
  const cc = page.getByRole('button', { name: /Connect a coach/ }); R.ccCount = await cc.count();
  if (R.ccCount) { await cc.first().click(); await page.waitForTimeout(2500); R.c2 = await L.controls(page); }
  return R;
};
