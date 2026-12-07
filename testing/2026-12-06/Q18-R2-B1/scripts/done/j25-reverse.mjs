import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const seg = async (a, b = 1200) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 400) : t.slice(i, i + b); };
  await page.getByLabel('Reason (required)').fill('');
  await page.getByRole('button', { name: 'Review correction' }).click(); await page.waitForTimeout(2000);
  R.empty = await page.getByRole('alert').allInnerTexts(); await L.shot(page, 'fees-v3-SC-009--reverse-no-reason');
  await page.getByLabel('Reason (required)').fill('Q40 test: cash counted twice');
  await page.getByRole('button', { name: 'Review correction' }).click(); await page.waitForTimeout(2000);
  const conf = page.getByRole('button', { name: /Confirm/ }); R.conf = await conf.allInnerTexts();
  await conf.first().click(); await page.waitForTimeout(6000); await H.clean(page);
  R.after = await seg('Balance', 1500); await L.shot(page, 'core-fees-X-043--reversed', true);
  // dispute
  await page.getByLabel('Reason (required)').fill('');
  await page.getByRole('button', { name: 'Open dispute' }).click(); await page.waitForTimeout(2500);
  R.dispEmpty = await page.getByRole('alert').allInnerTexts(); R.dispEmptyC = (await L.controls(page)).buttons;
  await page.getByLabel('Reason (required)').fill('Q40 parent says paid in cash');
  await page.getByRole('button', { name: 'Open dispute' }).click(); await page.waitForTimeout(2500);
  const c2 = page.getByRole('button', { name: /Confirm/ }); R.c2 = await c2.allInnerTexts(); if (await c2.count()) { await c2.first().click(); await page.waitForTimeout(5000); }
  await H.clean(page); R.disp = await seg('Kiara Test · 2026-11', 2200); await L.shot(page, 'fees-v3-SC-016--dispute', true);
  return R;
};
