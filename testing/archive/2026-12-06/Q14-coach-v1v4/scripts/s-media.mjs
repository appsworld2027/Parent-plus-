const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Tue, 8 Dec' }).click(); await wait(1200);
  await page.getByRole('button', { name: /^Attendance for QA Clay Juniors at 17:30/ }).click(); await wait(2500);
  await page.getByRole('button', { name: 'Class photos, videos and consent' }).click(); await wait(2500);
  const t = await texts(); const i = t.indexOf('photo'); console.log('=== MEDIA\n' + t.slice(60, 2500));
  console.log((await controls()).filter(c => !/tab\]|present|late|absent|excused/.test(c)).join('\n'));
  await shot('core-class-media-V4-S-26', '01-media-panel');
};
