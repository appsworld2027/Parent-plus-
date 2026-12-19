export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await page.getByRole('button', { name: 'Record manual payment' }).click(); await page.waitForTimeout(2500);
  R.form = (await L.text(page)).slice(80, 1200); R.c = await L.controls(page);
  R.attrs = await page.locator('input').evaluateAll(es => es.filter(e => e.offsetParent !== null).map(e => [e.getAttribute('aria-label'), e.maxLength, e.inputMode, e.value]));
  await L.shot(page, 'Q40-record-payment-form', true);
  return R;
};
