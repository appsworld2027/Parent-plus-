import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs?v=2';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.go(page, L, 'Students');
  for (const [n, ph] of [['Ria Test', '+910000000001'], ['Tara Test', ''], ['Aarav Test', '']]) {
    await page.getByRole('button', { name: 'Add a student' }).first().click(); await page.waitForTimeout(1500);
    await page.getByLabel('Student name').fill(n); if (ph) { await page.getByLabel('Guardian name').fill('Asha Test'); await page.getByLabel('Guardian phone').fill(ph); }
    await page.getByRole('checkbox', { name: /Q40 Pots/ }).check();
    await page.getByRole('button', { name: 'Save student', exact: true }).click(); await page.waitForTimeout(3500);
    await H.go(page, L, 'Students');
  }
  R.s = (await L.text(page)).slice(0, 900); await L.shot(page, 'core-roster-X-038--one-batch-three', true);
  return R;
};
