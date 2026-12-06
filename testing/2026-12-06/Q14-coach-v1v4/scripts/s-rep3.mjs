const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
const sec = (t, a, n = 1200) => { const i = t.indexOf(a); return i < 0 ? '(not found: ' + a + ')' : t.slice(i, i + n); };
export default async ({ page, shot, texts, controls, wait, net }) => {
  let n0;
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Holidays' }).click(); await wait(1500);
  await page.getByLabel('Holiday date').fill('2026-12-22'); await page.getByLabel('Holiday name').fill('QA Holiday');
  n0 = net.length; await page.getByRole('button', { name: 'Add holiday' }).click(); await wait(2500);
  console.log('holiday add', W(net, n0), sec(await texts(), 'Your holidays', 300));
  await page.getByRole('button', { name: 'Repeating schedule' }).click(); await wait(1500);
  await page.getByLabel('Batch for the repeating schedule').selectOption({ label: 'QA Clay Juniors' }); await wait(1500);
  await page.getByRole('button', { name: 'Repeat a class weekly' }).click(); await wait(1500);
  const set = async (d, s, e, w) => { await page.getByLabel('First class date').fill(d); await page.getByLabel('Start time').fill(s); await page.getByLabel('End time').fill(e); await page.getByLabel('Number of weeks').fill(w); };
  const prev = page.getByRole('button', { name: 'Preview repeating classes' });
  for (const w of ['0', '53', '2.5', '-1']) { await set('2026-12-08', '17:00', '18:00', w); n0 = net.length; await prev.click(); await wait(1200); console.log('weeks', w, W(net, n0), JSON.stringify(sec(await texts(), 'Number of weeks', 1).length), (await texts()).split('\n').filter(l => /week|between|1 to|52/i.test(l)).slice(0, 3)); }
  await shot('repeating-classes-X-005', '01-weeks-invalid', 'Preview repeating classes');
  await set('2026-12-08', '17:00', '18:00', '4'); n0 = net.length; await prev.click(); await wait(2500);
  const t = await texts(); console.log('PREVIEW writes', W(net, n0), '\n' + sec(t, 'Number of weeks', 1200));
  await shot('repeating-classes-V4-S-15', '05-preview', 'Preview repeating classes');
  console.log((await controls()).filter(c => /Create|Preview|class/i.test(c) && !/QA Clay Juniors at|tab\]/.test(c)).join('\n'));
  // change rule after preview
  await page.getByLabel('End time').fill('18:30'); await wait(800);
  console.log('after rule change create present?', await page.getByRole('button', { name: /Create/ }).count(), sec(await texts(), 'Number of weeks', 300));
  await shot('repeating-classes-V4-S-15', '06-rule-changed-after-preview', 'Number of weeks');
  await page.getByLabel('End time').fill('18:00'); await prev.click(); await wait(2500);
  const create = page.getByRole('button', { name: /Create/ }).first();
  n0 = net.length; await create.dblclick(); await wait(5000);
  console.log('CREATE writes', W(net, n0), '\n' + sec(await texts(), 'Number of weeks', 800));
  await shot('repeating-classes-V4-S-15', '07-created-double-tap');
  // retry: preview again same rule
  if (await prev.count()) { n0 = net.length; await set('2026-12-08', '17:00', '18:00', '4'); await prev.click(); await wait(2500); console.log('RETRY preview', W(net, n0), sec(await texts(), 'Number of weeks', 600)); await shot('repeating-classes-V4-S-15', '08-retry-nothing-new', 'Number of weeks'); }
};
