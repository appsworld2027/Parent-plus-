export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await page.getByRole('button', { name: 'Create a batch' }).first().click(); await page.waitForTimeout(2000);
  R.form = await L.text(page); R.c = await L.controls(page);
  R.attrs = await page.locator('input,textarea').evaluateAll(es => es.filter(e => e.offsetParent !== null).map(e => [e.getAttribute('aria-label'), e.maxLength, e.type, e.inputMode]));
  await L.shot(page, 'Q40-batch-form', true);
  return R;
};
