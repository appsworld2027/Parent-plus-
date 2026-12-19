const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Repeating schedule' }).click(); await wait(2000);
  await shot('repeating-classes-V4-S-15', '01-form');
  console.log('=== REP\n' + (await texts()).slice(60, 1800));
  console.log((await controls()).filter(c => !/tab\]|, \d+ Dec/.test(c)).join('\n'));
  console.log('inputs', await page.evaluate(() => [...document.querySelectorAll('input,select')].map(i => `${i.getAttribute('aria-label')}=${i.value}:${i.type}`)));
};
