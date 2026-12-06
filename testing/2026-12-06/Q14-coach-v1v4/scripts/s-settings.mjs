export default async ({ page, shot, texts, controls, wait }) => {
  await wait(2000); await page.getByText('☰').first().click(); await wait(1200);
  await page.getByRole('button', { name: 'Settings and account' }).click(); await wait(2500);
  const t = await texts(); console.log(t.slice(60, 3500));
  console.log((await controls()).filter(c => /close|Close|delete|Delete|export|Sign out|data/i.test(c)).join('\n'));
  await shot('EXP-settings', '390');
};
