export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Holidays' }).click(); await wait(1500);
  const rm = page.getByRole('button', { name: /^Remove QA Holiday/ }); if (await rm.count()) { await rm.click(); await wait(2500); }
  console.log('holiday after', (await texts()).match(/Your holidays[\s\S]{0,200}/)?.[0]);
  await page.getByRole('tab', { name: 'Today' }).first().click(); await wait(2500);
  const d = page.getByRole('button', { name: /voice note drafts? to review/ }); console.log('drafts entry', await d.count());
  if (await d.count()) { await d.first().click(); await wait(3000); console.log((await texts()).slice(100, 900)); console.log((await controls()).filter(c => /Discard|Review|Open|draft/i.test(c)).join('\n')); }
};
