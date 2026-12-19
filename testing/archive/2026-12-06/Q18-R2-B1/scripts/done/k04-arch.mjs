import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  const seg = async (a, b = 900) => { const t = await L.text(page); const i = t.indexOf(a); return i < 0 ? t.slice(0, 600) : t.slice(i, i + b); };
  await H.go(page, L, 'Students'); R.list = await seg('Students |', 500);
  await page.getByText('Tara Test', { exact: true }).first().click(); await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Archive Tara Test' }).click(); await page.waitForTimeout(2500);
  R.arch1 = await seg('Tara Test', 600); R.archC = (await L.controls(page)).buttons.filter(b => /Archive|Confirm|Keep|Cancel/.test(b));
  const c = page.getByRole('button', { name: /Confirm|Archive Tara/ }).last(); await c.click(); await page.waitForTimeout(4000);
  R.arch2 = await seg('Students', 600); await H.clean(page);
  await H.go(page, L, 'Students'); await page.getByRole('button', { name: 'Archived', exact: true }).click(); await page.waitForTimeout(3000);
  R.archivedList = await seg('Students |', 700); await L.shot(page, 'restore-archived-X-014--archived-list', true);
  const t = page.getByText('Tara Test', { exact: true }).first(); await t.click(); await page.waitForTimeout(3000);
  R.archDetail = await seg('Tara Test', 700); R.adc = (await L.controls(page)).buttons.filter(b => /Restore|Archive/.test(b));
  const rb = page.getByRole('button', { name: /Restore/ }).first(); await rb.dblclick(); await page.waitForTimeout(4000);
  R.restored = await seg('Tara Test', 700); await L.shot(page, 'restore-archived-X-006--restored', true);
  await H.go(page, L, 'Students'); R.listAfter = await seg('Students |', 500);
  return R;
};
