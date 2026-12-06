const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => {
  await wait(3000);
  await shot('coach-v3-nav-today-X-003', '01-today-top-next-class', 'Good morning');
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Run one-minute class' }).click(); await wait(2000);
  await shot('coach-spotlight-V4-S-18', '01-step1');
  console.log('=== STEP1\n' + (await texts()).slice(60, 1500));
  console.log((await controls()).filter(c => !/tab\]/.test(c)).join('\n'));
  // mark attendance: Aarav present, Kiara late, Ria absent, Vihaan excused
  for (const [n, s] of [['Aarav', 'present'], ['Kiara', 'late'], ['Ria', 'absent'], ['Vihaan', 'excused']]) { const l = page.getByLabel(`${n}: ${s}`, { exact: true }).first(); if (await l.count()) await l.click(); }
  await wait(500);
  const nxt = page.getByRole('button', { name: /Save attendance|Next|Continue/ }).first();
  let n0 = net.length; await nxt.click(); await wait(3000);
  console.log('after step1 writes', W(net, n0));
  await shot('coach-spotlight-V4-S-18', '02-step2');
  console.log('=== STEP2\n' + (await texts()).slice(60, 1800));
  console.log((await controls()).filter(c => !/tab\]/.test(c)).join('\n'));
  console.log('elapsed', Date.now() - t0);
};
