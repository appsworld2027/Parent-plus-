const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Holidays' }).click(); await wait(2000);
  const t = await texts(); console.log('=== HOL\n' + t.slice(t.indexOf('Jump to a date'), t.indexOf('Jump to a date') + 1500));
  console.log((await controls()).filter(c => !/tab\]|, \d+ Dec|QA Clay Juniors at/.test(c)).join('\n'));
  console.log('inputs', await page.evaluate(() => [...document.querySelectorAll('input,select')].map(i => `${i.getAttribute('aria-label')}=${i.value}:${i.type}`)));
  await shot('repeating-classes-V4-S-15', '04-holidays', 'Holidays');
};
