export default async ({ page, shot, texts, controls, wait }) => {
  await wait(3000);
  await shot('coach-v3-nav-today-X-002', '01-today-with-class');
  console.log('myweek', await page.getByText('My week', { exact: true }).count(), (await texts()).match(/My week[\s\S]{0,200}/)?.[0]);
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(2500);
  await shot('coach-v3-schedule-post-X-001', '01-schedule');
  console.log('=== SCHEDULE\n' + (await texts()).slice(0, 3000));
  console.log((await controls()).join('\n'));
};
