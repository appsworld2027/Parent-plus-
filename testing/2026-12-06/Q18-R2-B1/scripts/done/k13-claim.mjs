export default async ({ L, accounts }) => {
  const page = accounts.parent.page; const R = {}; const btn = n => page.getByRole('button', { name: n, exact: true }).first();
  await page.getByLabel('Child receiving this feedback').selectOption({ label: 'Ria Test' }).catch(e => R.selErr = String(e).slice(0, 100));
  await page.getByLabel('Coach invitation code').fill('0'.repeat(64)); await btn('Review coach invitation').click(); await page.waitForTimeout(4000);
  R.wrong = await page.getByRole('alert').allInnerTexts().catch(() => []); R.wrongT = (await L.text(page)).slice(-700);
  await L.shot(page, 'coach-w1-families-Q7-001--wrong-code', true);
  await page.getByLabel('Coach invitation code').fill('5cd3965c0056405eb56ae3963355c82c7e95a06c6f8b443f90ff788c230be0b0'); await btn('Review coach invitation').click(); await page.waitForTimeout(4000);
  R.review = (await L.text(page)).slice(-900);
  await page.getByText('This is the right coach and child').click(); await btn('Request coach approval').dblclick(); await page.waitForTimeout(5000);
  R.req = (await L.text(page)).slice(0, 1500); await L.shot(page, 'coach-w1-families-SC-013--requested', true);
  return R;
};
