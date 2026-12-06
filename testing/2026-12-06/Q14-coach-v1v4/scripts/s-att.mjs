export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(2000);
  await page.getByRole('button', { name: /^Attendance for QA Clay Juniors/ }).click(); await wait(2500);
  await shot('core-classes-attendance-V4-S-17', '01-open-none-premarked');
  const pressed = await page.evaluate(() => [...document.querySelectorAll('[aria-pressed=true],[aria-checked=true],[aria-selected=true]')].map(e => e.innerText || e.getAttribute('aria-label')));
  console.log('premarked', pressed);
  console.log((await controls()).filter(c => /present|late|absent|excused|Save|Mark/i.test(c)).join('\n'));
  // save with nothing marked
  let n0 = net.length;
  const save = page.getByRole('button', { name: /Save attendance/ }).first();
  await save.click(); await wait(2000);
  await shot('core-classes-attendance-V4-S-17', '02-save-none-marked', save);
  console.log('save-none writes', net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`));
  console.log((await texts()).match(/.{0,120}(unmarked|not marked|Mark|marked)[^\n]{0,160}/gi)?.slice(0, 8));
  // mark two only
  const rows = ['Aarav', 'Kiara', 'Ria', 'Vihaan'];
  const btn = (name, st) => page.getByLabel(`${name}: ${st}`, { exact: true }).first();
  const names = await page.evaluate(() => [...document.querySelectorAll('[role=button],button,[role=radio]')].map(e => e.getAttribute('aria-label') || e.innerText).filter(t => /present/i.test(t)).slice(0, 6));
  console.log('present labels', names);
  await btn('Aarav', 'present').click(); await btn('Kiara', 'late').click(); await wait(500);
  n0 = net.length;
  await save.click(); await wait(2500);
  await shot('core-classes-attendance-V4-S-17', '03-save-two-of-four', save);
  console.log('partial writes', net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`));
  console.log((await texts()).slice(0, 1800));
  console.log('roles', await page.getByLabel('Aarav: present').evaluate(e => e.tagName + ' ' + e.getAttribute('role') + ' ' + e.getAttribute('aria-pressed') + ' ' + e.getAttribute('aria-checked')));
  // mark rest and save; reload and verify persisted
  await btn('Ria', 'absent').click(); await btn('Vihaan', 'excused').click(); await wait(400);
  n0 = net.length; await save.click(); await wait(2500);
  console.log('full writes', net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s} ${n.ms}ms`));
  await shot('core-classes-attendance-X-002', '01-saved-all-four', save);
  console.log((await texts()).match(/.{0,100}(saved|Saved|marked)[^\n]{0,120}/g)?.slice(0, 8));
  await page.reload(); await page.getByRole('tab', { name: 'Schedule' }).first().waitFor({ timeout: 30000 }); await wait(2500);
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(2000);
  await page.getByRole('button', { name: /^Attendance for QA Clay Juniors/ }).click(); await wait(2500);
  await shot('core-classes-attendance-X-026', '01-after-reload');
  console.log('after reload', (await texts()).match(/Showing[^\n]*/)?.[0], await page.getByLabel('Ria: absent').evaluate(e => e.outerHTML.slice(0, 300)));
};
