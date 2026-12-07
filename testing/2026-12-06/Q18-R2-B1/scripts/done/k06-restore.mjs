import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const seg = async (a, b = 900) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 600) : t.slice(i, i + b); };
  await L.shot(page, 'restore-archived-X-025--archived-name-reuse-refused', true);
  await H.clean(page); const bk = page.getByRole('button', { name: 'Back to batches' }); if (await bk.count()) { await bk.click(); await page.waitForTimeout(1500); } await H.clean(page);
  await page.getByRole('button', { name: 'Load all saved batches' }).click(); await page.waitForTimeout(3000);
  R.all = await seg('Your batches'); R.allc = (await L.controls(page)).buttons.filter(b => /Restore|Archive/.test(b));
  await L.shot(page, 'restore-archived-SC-006--load-all', true);
  const rs = page.getByRole('button', { name: /Restore/ }).first();
  if (await rs.count()) { await rs.dblclick(); await page.waitForTimeout(3500); const c2 = page.getByRole('button', { name: /^Confirm/ }); if (await c2.count()) { await c2.first().click(); await page.waitForTimeout(3500); } }
  R.after = await seg('Your batches', 900); R.al = await page.getByRole('alert').allInnerTexts().catch(() => []);
  await L.shot(page, 'restore-archived-SC-006--restored', true);
  return R;
};
