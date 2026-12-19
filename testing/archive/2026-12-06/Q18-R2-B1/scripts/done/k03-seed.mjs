import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await L.shot(page, 'core-roster-X-038--empty', true);
  await page.getByText('Batches', { exact: true }).last().click(); await page.waitForTimeout(2500);
  await L.shot(page, 'restore-archived-X-014--no-batches', true);
  for (const b of ['Q40 Pots', 'Q40 Arch']) {
    await page.getByRole('button', { name: 'Create a batch' }).first().click(); await page.waitForTimeout(1500);
    await page.getByLabel('Batch name').fill(b); await page.getByLabel('Monthly fee (₹)').fill('1500');
    await page.getByRole('button', { name: 'Save batch' }).click(); await page.waitForTimeout(3500); await H.clean(page);
    const bk = page.getByRole('button', { name: 'Back to batches' }); if (await bk.count()) { await bk.click(); await page.waitForTimeout(1500); }
  }
  R.b = (await L.text(page)).slice(0, 900);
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
