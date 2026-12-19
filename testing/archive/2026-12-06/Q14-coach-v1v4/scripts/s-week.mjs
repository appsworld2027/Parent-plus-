export default async ({ page, shot, texts, controls, wait, net }) => {
  await wait(3000);
  const t = await texts(); console.log(t.slice(t.indexOf('My week'), t.indexOf('My week') + 500));
  console.log((await controls()).filter(c => /week|Week|slot|lesson/i.test(c)).join('\n'));
  const mw = page.getByText('My week', { exact: true }).first();
  await mw.click(); await wait(2000);
  console.log('after click\n' + (await texts()).slice(0, 1500));
  console.log((await controls()).filter(c => !/tab\]/.test(c)).join('\n'));
  await shot('coach-w4-business-SC-017', '01-my-week');
};
