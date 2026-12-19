import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.go(page, L, 'Students'); await page.getByText('Ria Test', { exact: true }).first().click(); await page.waitForTimeout(3000);
  await page.getByLabel('Invitation guardian email').fill('qa-q35-r2c-parent@example.test');
  await page.getByText('I checked this guardian email', { exact: false }).click();
  await page.getByRole('button', { name: 'Create Parent invitation' }).dblclick(); await page.waitForTimeout(5000);
  const t = await L.text(page); R.code = (t.match(/[0-9a-f]{64}/) || [])[0] || null;
  const i = t.indexOf('Parent connection'); R.seg = t.slice(i, i + 1200);
  await L.shot(page, 'coach-w1-families-Q7-011--invite-created', true);
  return R;
};
