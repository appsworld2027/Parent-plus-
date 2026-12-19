export default async ({ L, accounts, signup }) => {
  const R = {};
  R.signup = await signup('coach', 'qa-q35-r2c-coach@example.test');
  const page = accounts.coach.page;
  await page.getByLabel('Your name').fill('Coach Q40 Two'); await page.getByLabel('Academy name').fill('QA-q40r2c-Academy');
  await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.waitForTimeout(9000);
  await page.getByLabel('Class name').fill('Q40 Pots'); await page.getByLabel('Start time today').fill('23:30');
  await page.getByLabel('Children names').fill('Ria Test\nAarav Test\nKiara Test\nTara Test');
  await page.getByRole('button', { name: 'Create my class' }).click(); await page.waitForTimeout(9000);
  R.qs = (await L.text(page)).slice(0, 400);
  return R;
};
