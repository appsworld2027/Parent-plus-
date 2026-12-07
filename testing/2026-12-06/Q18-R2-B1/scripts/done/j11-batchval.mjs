import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  async function toBatches() { await H.clean(page); const b = page.getByRole('button', { name: 'Back to batches' }); if (await b.count()) { await b.first().click(); await page.waitForTimeout(1200); await H.clean(page); } }
  async function n() { const m = (await L.text(page)).match(/(\d+) active, (\d+) archived/); return m ? m[1] : '?'; }
  async function attempt(id, name, fee, shotName) {
    await toBatches(); const before = await n();
    await page.getByRole('button', { name: 'Create a batch' }).first().click(); await page.waitForTimeout(1500);
    await page.getByLabel('Batch name').fill(name); if (fee !== undefined) await page.getByLabel('Monthly fee (₹)').fill(fee);
    const feeTyped = fee !== undefined ? await page.getByLabel('Monthly fee (₹)').inputValue() : '';
    await page.getByRole('button', { name: 'Save batch' }).click(); await page.waitForTimeout(3500);
    const alerts = await page.getByRole('alert').allInnerTexts().catch(() => []);
    const onForm = await page.getByRole('button', { name: 'Save batch' }).count();
    const t = (await L.text(page)).replace(/.*THE PEOPLE BEHIND YOUR TEACHING \| /, '').slice(0, 400);
    let s; if (shotName) s = await L.shot(page, shotName);
    await toBatches(); const after = await n();
    R.push({ id, name: name.slice(0, 30), fee, feeTyped, onForm: !!onForm, alerts, t, before, after, s });
  }
  await attempt('name-empty', '', '2500', 'core-roster-X-003--batch-name-empty');
  await attempt('name-spaces', '     ', '2500');
  await attempt('dup-exact', 'Q40 Clay', '', 'core-roster-X-049--dup-exact');
  await attempt('dup-case-space', '  q40 CLAY  ', '');
  await attempt('fee-neg', 'Q40 Fee neg', '-1', 'core-roster-X-007--fee-neg');
  await attempt('fee-3dp', 'Q40 Fee 3dp', '12.345');
  await attempt('fee-comma', 'Q40 Fee comma', '1,500');
  await attempt('fee-rupee', 'Q40 Fee rupee', '₹500');
  await attempt('fee-over', 'Q40 Fee over', '1000000000.00', 'core-roster-X-008--fee-over');
  await attempt('fee-0', 'Q40 Fee zero', '0');
  await attempt('fee-1999.50', 'Q40 Fee decimal', '1999.50', 'core-roster-X-009--fee-decimal');
  await attempt('fee-max', '  आरव शर्मा  ', '999999999', 'core-roster-X-005--hindi-max');
  await attempt('name-script', '<script>alert(1)</script>', '2500');
  await attempt('name-101', 'b'.repeat(101), '100');
  await L.shot(page, 'core-roster-X-038--batches-many', true);
  R.push({ list: await L.text(page) });
  return R;
};
