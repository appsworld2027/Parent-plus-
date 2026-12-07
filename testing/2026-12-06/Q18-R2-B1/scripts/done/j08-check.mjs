import * as H from '/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1/scripts/h.mjs';
export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await H.go(page, L, 'Students');
  await page.getByRole('button', { name: 'Add a student' }).first().click(); await page.waitForTimeout(1500);
  R.maxlen = await page.locator('input').evaluateAll(es => es.map(e => [e.getAttribute('aria-label'), e.maxLength, e.type, e.inputMode]));
  await page.getByLabel('Age (optional)').fill('1000'); R.age1000 = await page.getByLabel('Age (optional)').inputValue();
  await page.getByLabel('Student name').fill('a'.repeat(101)); R.name101len = (await page.getByLabel('Student name').inputValue()).length;
  await L.shot(page, 'core-roster-X-016--age-1000-typed');
  for (const q of ['Q40 Age 1000', 'Q40 Phone 31', 'Q40 Mail trim', 'script']) {
    try { await H.openStudent(page, L, q); R[q] = (await L.text(page)).replace(/.*THE PEOPLE BEHIND YOUR TEACHING \| /, '').slice(0, 1200); await L.shot(page, 'Q40-detail-' + q.replace(/[^a-z0-9]/gi, '')); }
    catch (e) { R[q] = 'ERR ' + String(e).slice(0, 100) + (await L.text(page)).slice(0, 400); }
  }
  return R;
};
