export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await L.tab(page, 'Students');
  await page.getByRole('button', { name: 'Add a student' }).first().click(); await page.waitForTimeout(1500);
  R.maxlen = await page.locator('input').evaluateAll(es => es.map(e => [e.getAttribute('aria-label'), e.maxLength, e.type, e.inputMode]));
  await page.getByLabel('Age (optional)').fill('1000'); R.age1000 = await page.getByLabel('Age (optional)').inputValue();
  await page.getByLabel('Student name').fill('a'.repeat(101)); R.name101len = (await page.getByLabel('Student name').inputValue()).length;
  await L.shot(page, 'core-roster-X-016--age-1000-typed');
  await page.getByRole('button', { name: 'Back to students' }).click(); await page.waitForTimeout(1000);
  const dc = page.getByRole('button', { name: 'Discard changes' }); if (await dc.count()) await dc.click();
  await page.waitForTimeout(1500);
  for (const q of ['Q40 Age 1000', 'Q40 Phone 31', 'Q40 Mail trim', '<script>']) {
    await page.getByLabel('Search students').fill(q); await page.getByRole('button', { name: 'Search', exact: true }).click(); await page.waitForTimeout(2000);
    const row = page.getByRole('button', { name: new RegExp(q.replace(/[<>]/g, '.')) }).first();
    if (await row.count()) { await row.click(); await page.waitForTimeout(2500); R[q] = (await L.text(page)).slice(0, 1500); await L.shot(page, 'Q40-detail-' + q.replace(/[^a-z0-9]/gi, '')); await L.tab(page, 'Students'); }
    else R[q] = 'no row: ' + (await L.text(page)).slice(0, 300);
  }
  await page.getByLabel('Search students').fill(''); await page.getByRole('button', { name: 'Search', exact: true }).click();
  return R;
};
