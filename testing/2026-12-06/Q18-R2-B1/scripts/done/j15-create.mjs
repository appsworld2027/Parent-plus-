export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await page.getByRole('button', { name: 'Create these invoices' }).dblclick(); await page.waitForTimeout(3000);
  R.a = await L.text(page); R.c = await L.controls(page); await L.shot(page, 'Q40-create-confirm');
  const conf = page.getByRole('button', { name: /Confirm/ });
  if (await conf.count()) { await conf.first().dblclick(); await page.waitForTimeout(8000); }
  R.b = await L.text(page); await L.shot(page, 'core-fees-X-042--create-double', true);
  return R;
};
