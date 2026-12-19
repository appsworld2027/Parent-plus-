export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(2000);
  await page.getByRole('button', { name: 'Add a class' }).click(); await wait(2000);
  await shot('coach-v3-schedule-post-X-003', '01-add-class-form');
  console.log('=== ADD\n' + (await texts()).slice(60, 2000));
  console.log((await controls()).filter(c => !/tab\]|, \d+ Dec/.test(c)).join('\n'));
};
