export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const back = async () => { await L.tab(page, 'Students'); };
  await L.btn(page, 'Add a student').click(); await page.waitForTimeout(2000);
  R.add = await L.text(page); R.addc = await L.controls(page); await L.shot(page, 'Q40-add-student-form', true);
  await back();
  await L.btn(page, 'Batches').click(); await page.waitForTimeout(2500);
  R.batches = await L.text(page); R.batchc = await L.controls(page); await L.shot(page, 'Q40-batches', true);
  await back();
  await L.btn(page, 'Scan student list').click(); await page.waitForTimeout(2500);
  R.scan = await L.text(page); R.scanc = await L.controls(page); await L.shot(page, 'Q40-scan', true);
  return R;
};
