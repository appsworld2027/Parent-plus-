import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.go(page, L, 'Students');
  await page.getByText('Batches', { exact: true }).last().click(); await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'Edit Q40 Clay' }).click(); await page.waitForTimeout(2000);
  await page.getByLabel('Monthly fee (₹)').fill('1500');
  await page.getByRole('button', { name: 'Save batch' }).click(); await page.waitForTimeout(3500);
  R.edit = (await L.text(page)).slice(150, 700);
  await H.go(page, L, 'Fees');
  await page.getByRole('button', { name: 'Create monthly invoices' }).click(); await page.waitForTimeout(3000);
  R.cmi = await L.text(page); R.c = await L.controls(page); await L.shot(page, 'Q40-create-monthly', true);
  return R;
};
