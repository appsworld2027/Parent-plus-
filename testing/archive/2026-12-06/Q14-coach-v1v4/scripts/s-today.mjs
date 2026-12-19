export default async ({ page, shot, texts, wait, net }) => {
  await wait(4000);
  console.log('h1s', await page.evaluate(() => [...document.querySelectorAll('h1,[role=heading]')].map(e => e.getAttribute('aria-level') + ':' + e.innerText.slice(0, 40))));
  console.log('myweek count', await page.getByText('My week', { exact: true }).count(), 'loading', await page.getByText(/Loading your week/).count());
  await shot('coach-v3-nav-today-X-001', '01-today-empty');
  // quick start validation
  const create = page.getByRole('button', { name: 'Create my class' });
  await create.scrollIntoViewIfNeeded();
  await create.click(); await wait(1500);
  await shot('coach-w4-business-SC-018', '01-quickstart-empty-submit');
  console.log('empty ->', (await texts()).match(/.{0,80}(Enter|Add|name|time)[^\n]{0,80}/g)?.slice(0, 6));
  await page.getByLabel('Class name').fill('QA Clay Juniors');
  await page.getByLabel('Start time today').fill('25:99');
  await page.getByLabel('Children names').fill('Ria\nAarav\nKiara\nVihaan');
  await create.click(); await wait(1500);
  await shot('coach-w4-business-SC-018', '02-quickstart-bad-time');
  const t = await texts(); console.log('badtime ->', t.slice(0, 400));
  await page.getByLabel('Start time today').fill('17:00');
  const before = net.length;
  await create.dblclick(); await wait(7000);
  console.log('posts after create', net.slice(before).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s} ${n.ms}ms`));
  await shot('coach-w4-business-SC-018', '03-quickstart-created');
  console.log((await texts()).slice(0, 3000));
};
