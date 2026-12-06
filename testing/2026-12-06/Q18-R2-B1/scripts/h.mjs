// shared job helpers
export async function clean(page) {
  for (let i = 0; i < 3; i++) {
    const dc = page.getByRole('button', { name: 'Discard changes' }); if (await dc.count()) { await dc.first().click(); await page.waitForTimeout(1000); }
    const ds = page.getByRole('button', { name: 'Dismiss' }); if (await ds.count()) { await ds.first().click().catch(() => {}); await page.waitForTimeout(300); }
  }
}
export async function go(page, L, tabName) {
  await clean(page);
  for (const b of ['Back to students', 'Back to fees', 'Back']) { const x = page.getByRole('button', { name: b, exact: true }); if (await x.count()) { await x.first().click().catch(() => {}); await page.waitForTimeout(1000); await clean(page); } }
  await L.tab(page, tabName); await clean(page);
  if (tabName === 'Students' && !(await page.getByRole('button', { name: 'Add a student' }).count())) { const sb = page.getByRole('button', { name: 'Students', exact: true }); if (await sb.count()) { await sb.first().click(); await page.waitForTimeout(1500); } }
}
export async function reload(page) { await page.goto(page.url().split('#')[0], { waitUntil: 'networkidle' }); await page.getByRole('tab', { name: /Today/ }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1500); }
export async function openStudent(page, L, name) {
  await go(page, L, 'Students');
  await page.getByLabel('Search students').fill(name); await page.getByRole('button', { name: 'Search', exact: true }).click(); await page.waitForTimeout(2000);
  const row = page.getByRole('button', { name: new RegExp('^.{0,3}' + name.replace(/[.*+?^${}()|[\]\\<>]/g, '.')) }).first();
  await row.click({ timeout: 8000 }); await page.waitForTimeout(2500);
}
