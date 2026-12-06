const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => {
  await wait(2000);
  await page.getByText('☰').first().click(); await wait(1200);
  await page.getByRole('button', { name: 'My Week' }).click(); await wait(2500);
  const t = await texts(); console.log('=== MYWEEK\n' + t.slice(60, 2200));
  console.log((await controls()).filter(c => !/tab\]/.test(c)).join('\n'));
  await shot('coach-w4-business-SC-017', '01-my-week');
};
