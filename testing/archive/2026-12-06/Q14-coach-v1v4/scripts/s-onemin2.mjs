const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Sun, 6 Dec' }).click(); await wait(1000);
  await page.getByRole('button', { name: /^Attendance for QA Clay Juniors at 16:00/ }).click(); await wait(2500);
  const t0 = Date.now(); let n0 = 0;
  await page.getByLabel('Class update text').fill('Great class today. Aarav helped everyone tidy up.');
  await wait(1200); console.log('preview disabled', await page.getByRole('button', { name: 'Preview update' }).isDisabled());
  console.log('group naming child', (await texts()).split('\n').filter(l => /name|Aarav|Remove|child/i.test(l)).slice(0, 6));
  await shot('coach-spotlight-V4-S-18', '05-group-text-names-child', 'Preview update');
  await page.getByLabel('Class update text').fill('Great class today. Everyone practised a new skill.');
  n0 = net.length; await page.getByRole('button', { name: 'Preview update' }).click(); await wait(2000);
  console.log('group ok', W(net, n0), (await texts()).slice((await texts()).indexOf('Class update for the group'), (await texts()).indexOf('Class update for the group') + 700));
  await shot('coach-spotlight-V4-S-18', '06-group-preview', 'Preview update');
  console.log((await controls()).filter(c => /Share|Send|Post|Publish|update/i.test(c) && !/tab\]/.test(c)).join('\n'));
  console.log('elapsed ms (topics..preview)', Date.now() - t0);
};
