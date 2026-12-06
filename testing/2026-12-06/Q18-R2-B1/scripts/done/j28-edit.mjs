import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const seg = async (a, b = 900) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 500) : t.slice(i, i + b); };
  await page.getByRole('button', { name: 'Edit student details' }).click(); await page.waitForTimeout(2500);
  R.ec = await L.controls(page);
  await page.getByLabel('Guardian name').fill('Asha Test'); await page.getByLabel('Guardian phone').fill('+910000000001');
  const cb = page.getByRole('checkbox', { name: /Q40 Fee decimal/ }); R.cbCount = await cb.count(); if (R.cbCount) await cb.first().check();
  await page.getByRole('button', { name: /^Save/ }).first().click(); await page.waitForTimeout(4000);
  R.after = await seg('Enrolments', 900); R.al = await page.getByRole('alert').allInnerTexts().catch(() => []);
  await L.shot(page, 'core-roster-X-030--edit-saved', true);
  return R;
};
