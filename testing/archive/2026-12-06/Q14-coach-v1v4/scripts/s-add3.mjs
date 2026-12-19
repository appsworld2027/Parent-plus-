const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => { let n0 = 0;
  const openForm = async () => { await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500); if (await page.getByRole('button', { name: 'Back to classes' }).count()) { await page.getByRole('button', { name: 'Back to classes' }).first().click(); await wait(1500); } console.log('add btn', await page.getByRole('button', { name: 'Add a class' }).count()); await page.getByRole('button', { name: 'Add a class' }).click(); await wait(1500); };
  const save = page.getByRole('button', { name: 'Save class' });
  const f = async (d, s, e, room) => { await page.getByLabel('Start date (YYYY-MM-DD)').fill(d); await page.getByLabel('Start time (HH:MM, 24 hour)').fill(s); await page.getByLabel('End time (HH:MM, 24 hour)').fill(e); await page.getByLabel('Class room or location').fill(room); };
  const msg = async () => (await texts()).split('\n').filter(l => /Choose|Enter|must|after|before|valid|past|could not|saved|exists|overlap|clash|attention/i.test(l)).slice(0, 5);
  await openForm();
  if (process.env.SKIPA) { } else {
  await f('2026-12-08', '18:00', '17:00', 'Studio 1'); n0 = net.length; await save.click(); await wait(2000);
  console.log('end<start', await msg(), W(net, n0)); await shot('core-classes-attendance-X-016', '01-end-before-start', save);
  await f('2026-12-08', '17:00', '17:00', 'Studio 1'); n0 = net.length; await save.click(); await wait(2000);
  console.log('zero-length', await msg(), W(net, n0)); await shot('core-classes-attendance-X-016', '02-zero-length', save); }
  await openForm();
  await f('2026-12-08', '17:00', '18:00', '<img src=x onerror=alert(1)> Studio 1'); n0 = net.length;
  let dialogs = 0; page.on('dialog', d => { dialogs++; d.dismiss(); });
  await save.dblclick(); await wait(4000);
  console.log('valid dbl', await msg(), W(net, n0)); await shot('core-classes-attendance-X-028', '01-double-tap-save');
  await openForm();
  await f('2026-12-08', '17:30', '18:30', 'Studio 2'); n0 = net.length; await save.click(); await wait(3000);
  console.log('overlap same batch', await msg(), W(net, n0)); await shot('core-classes-attendance-X-029', '01-overlapping-class-same-batch');
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Tue, 8 Dec' }).click(); await wait(1500);
  console.log('dialogs', dialogs, 'tue list', (await texts()).match(/Tue, 8 Dec[\s\S]{0,700}/g)?.slice(-1)[0]);
  await shot('core-classes-attendance-X-018', '01-schedule-tue-probe-inert', 'Tue, 8 Dec');
};
