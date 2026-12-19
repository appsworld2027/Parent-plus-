import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await page.getByRole('button', { name: 'Keep reviewing' }).click(); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Show recognised text' }).click(); await page.waitForTimeout(1500);
  const t = await L.text(page); const i = t.indexOf('Show recognised') ; R.ocr = t.slice(i - 50, i + 600); await L.shot(page, 'core-roster-scan-X-037--recognised-text', true);
  await page.getByRole('button', { name: /Review import/ }).click(); await page.waitForTimeout(2000);
  await page.getByRole('button', { name: 'Confirm student import' }).dblclick(); await page.waitForTimeout(9000);
  R.after = (await L.text(page)).slice(0, 1200); await L.shot(page, 'core-roster-scan-X-019--after-import', true);
  await H.go(page, L, 'Students'); R.list = (await L.text(page)).replace(/.*THE PEOPLE BEHIND YOUR TEACHING \| /, '').slice(0, 900);
  await L.shot(page, 'core-roster-scan-X-017--list', true);
  return R;
};
