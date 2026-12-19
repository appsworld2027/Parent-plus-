export default async ({ page, shot, texts, controls, wait }) => {
  await wait(2500);
  await page.getByRole('button', { name: /menu|Menu|☰/ }).first().click().catch(async () => { await page.getByText('☰').first().click(); });
  await wait(1500);
  await shot('coach-v3-nav-today-X-010', '01-menu-open');
  console.log((await texts()).slice(0, 2500)); console.log((await controls()).filter(c => !/tab\]/.test(c)).join('\n'));
};
