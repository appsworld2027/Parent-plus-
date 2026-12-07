export default async ({ L, accounts, signup }) => {
  const R = {};
  R.signup = await signup('coach', 'qa-q35-r2b-coach@example.test');
  const page = accounts.coach.page;
  await page.getByLabel('Your name').fill('Coach Q40 Test');
  await page.getByLabel('Academy name').fill('QA-q40r2-Academy');
  await page.getByRole('button', { name: 'Create my workspace' }).click();
  await page.waitForTimeout(9000);
  R.after = await L.text(page); await L.shot(page, 'Q40-onboard-after');
  const b = page.getByRole('button', { name: 'Create my class' });
  if (await b.count()) {
    await page.getByLabel('Class name').fill('Q40 Clay');
    await page.getByLabel('Start time today').fill('21:30');
    await page.getByLabel('Children names').fill('Ria Test\nAarav Test\nKiara Test\nTara Test');
    await b.click(); await page.waitForTimeout(9000);
    R.qs = await L.text(page); await L.shot(page, 'Q40-quickstart-after');
  }
  return R;
};
