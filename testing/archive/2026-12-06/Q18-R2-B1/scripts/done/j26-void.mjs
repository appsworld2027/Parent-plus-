import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const seg = async (a, b = 1200) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 400) : t.slice(i, i + b); };
  await page.getByLabel('Reason (required)').fill('Q40 test void after reversal');
  await page.getByRole('button', { name: 'Void invoice' }).click(); await page.waitForTimeout(2500);
  R.al = await page.getByRole('alert').allInnerTexts(); const c = page.getByRole('button', { name: /Confirm/ }); R.c = await c.allInnerTexts();
  if (await c.count()) { await c.first().click(); await page.waitForTimeout(5000); }
  await H.clean(page); R.after = await seg('Kiara Test · 2026-11', 900); await L.shot(page, 'core-fees-X-043--voided', true);
  await H.go(page, L, 'Fees'); await page.getByRole('button', { name: 'Nov', exact: true }).click(); await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Voided', exact: true }).click(); await page.waitForTimeout(2500);
  R.voidedList = await seg('Fees |', 900); await L.shot(page, 'core-fees-X-041--voided-filter', true);
  await page.getByRole('button', { name: 'All', exact: true }).click(); await page.waitForTimeout(2500);
  R.novAll = await seg('Fees |', 900); await L.shot(page, 'core-fees-X-041--nov-all', true);
  return R;
};
