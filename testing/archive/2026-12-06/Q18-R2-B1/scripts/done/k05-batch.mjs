import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const seg = async (a, b = 900) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 600) : t.slice(i, i + b); };
  await H.go(page, L, 'Students'); await page.getByText('Batches', { exact: true }).last().click(); await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'Archive batch Q40 Arch' }).click(); await page.waitForTimeout(2500);
  R.a1 = await page.getByRole('alert').allInnerTexts().catch(() => []); R.a1c = (await L.controls(page)).buttons.filter(b => /Confirm|Keep|Cancel|Archive/.test(b));
  const c = page.getByRole('button', { name: /^Confirm/ }); if (await c.count()) { await c.first().click(); await page.waitForTimeout(4000); }
  R.a2 = await seg('Your batches'); await H.clean(page);
  await page.getByRole('button', { name: 'Create a batch' }).first().click(); await page.waitForTimeout(1500);
  await page.getByLabel('Batch name').fill('Q40 Arch'); await page.getByRole('button', { name: 'Save batch' }).click(); await page.waitForTimeout(3500); await H.clean(page);
  const bk = page.getByRole('button', { name: 'Back to batches' }); if (await bk.count()) { await bk.click(); await page.waitForTimeout(1500); }
  await page.getByRole('button', { name: 'Load all saved batches' }).click(); await page.waitForTimeout(3000);
  R.all = await seg('Your batches'); R.allc = (await L.controls(page)).buttons.filter(b => /Restore/.test(b));
  const rs = page.getByRole('button', { name: /Restore/ }).first();
  if (await rs.count()) { await rs.click(); await page.waitForTimeout(3500); const c2 = page.getByRole('button', { name: /^Confirm/ }); if (await c2.count()) { await c2.first().click(); await page.waitForTimeout(3500); } }
  R.clash = await page.getByRole('alert').allInnerTexts().catch(() => []); R.clashT = await seg('Your batches', 700);
  await L.shot(page, 'restore-archived-X-025--name-clash', true);
  return R;
};
