import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const seg = async (a, b = 900) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 600) : t.slice(i, i + b); };
  R.editDisabled = await page.getByRole('button', { name: 'Edit Q40 Arch' }).getAttribute('aria-disabled'); await L.shot(page, 'core-roster-X-051--archived-edit-disabled', true);
  // offline add student
  await H.go(page, L, 'Students');
  await page.getByRole('button', { name: 'Add a student' }).first().click(); await page.waitForTimeout(1500);
  await page.getByLabel('Student name').fill('Q40 Offline Kid'); await page.getByRole('checkbox', { name: /Q40 Pots/ }).check();
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Save student', exact: true }).click(); await page.waitForTimeout(6000);
  R.off = await page.getByRole('alert').allInnerTexts().catch(() => []); R.offT = await seg('THE PEOPLE BEHIND', 500);
  R.kept = await page.getByLabel('Student name').inputValue().catch(() => null);
  await L.shot(page, 'core-roster-X-034--offline-save', true);
  await page.context().setOffline(false); await page.waitForTimeout(2000);
  const retry = page.getByRole('button', { name: /Retry|Save student/ }).first(); R.retryName = await retry.innerText().catch(() => null);
  await retry.click(); await page.waitForTimeout(6000);
  R.retry = await page.getByRole('alert').allInnerTexts().catch(() => []); R.retryT = await seg('THE PEOPLE BEHIND', 500);
  await H.go(page, L, 'Students'); R.list = await seg('Students |', 600); await L.shot(page, 'core-roster-X-034--after-retry', true);
  // fees load failure
  await page.route(/supabase\.co\/rest\/v1\/(fee_|rpc\/.*fee)/, r => r.abort());
  await H.go(page, L, 'Fees'); await page.getByRole('button', { name: 'Refresh fees' }).click().catch(() => {}); await page.waitForTimeout(5000);
  R.feesFail = await seg('Fees |', 700); await L.shot(page, 'core-fees-X-027--load-fail', true);
  await page.unroute(/supabase\.co\/rest\/v1\/(fee_|rpc\/.*fee)/);
  // roster load failure
  await page.route(/supabase\.co\/rest\/v1\/(students|enrolments|batches)/, r => r.abort());
  await H.go(page, L, 'Students'); await page.getByRole('button', { name: 'Refresh roster' }).click().catch(() => {}); await page.waitForTimeout(5000);
  R.rosFail = await seg('THE PEOPLE BEHIND', 700); await L.shot(page, 'core-roster-X-037--load-fail', true);
  await page.unroute(/supabase\.co\/rest\/v1\/(students|enrolments|batches)/);
  return R;
};
