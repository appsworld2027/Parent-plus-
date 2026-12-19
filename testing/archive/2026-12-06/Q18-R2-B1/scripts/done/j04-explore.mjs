export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  R.now = await L.text(page); R.nowc = await L.controls(page);
  await L.tab(page, 'Students'); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /^Batches/ }).first().click(); await page.waitForTimeout(2500);
  R.batches = await L.text(page); R.batchc = await L.controls(page); await L.shot(page, 'Q40-batches', true);
  await L.tab(page, 'Students');
  await page.getByRole('button', { name: /Scan student list/ }).first().click(); await page.waitForTimeout(2500);
  R.scan = await L.text(page); R.scanc = await L.controls(page); await L.shot(page, 'Q40-scan', true);
  return R;
};
