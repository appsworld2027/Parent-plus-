const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Repeating schedule' }).click(); await wait(1500);
  await page.getByLabel('Batch for the repeating schedule').selectOption({ label: 'QA Clay Juniors' }); await wait(2000);
  const t = await texts(); console.log('=== REP\n' + t.slice(t.indexOf('Batch for the repeating'), t.indexOf('Batch for the repeating') + 1500));
  console.log((await controls()).filter(c => !/tab\]|, \d+ Dec|QA Clay Juniors at/.test(c)).join('\n'));
  console.log('inputs', await page.evaluate(() => [...document.querySelectorAll('input,select')].map(i => `${i.getAttribute('aria-label')}=${i.value}:${i.type}`)));
  await shot('repeating-classes-V4-S-15', '02-batch-chosen', 'Batch for the repeating schedule');
  await page.getByRole('button', { name: 'Repeat a class weekly' }).click(); await wait(2000);
  const t2 = await texts(); console.log('=== WEEKLY\n' + t2.slice(60, 2500));
  console.log((await controls()).filter(c => !/tab\]|, \d+ Dec|QA Clay Juniors at/.test(c)).join('\n'));
  console.log('inputs', await page.evaluate(() => [...document.querySelectorAll('input,select')].map(i => `${i.getAttribute('aria-label')}=${i.value}:${i.type}`)));
  await shot('repeating-classes-V4-S-15', '03-weekly-form');
};
export const more = 1;
