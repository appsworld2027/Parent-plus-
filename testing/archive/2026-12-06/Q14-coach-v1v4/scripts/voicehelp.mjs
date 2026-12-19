export async function record({ page, wait, texts }, secs = 4, batch = 'QA Clay Juniors') {
  await page.getByRole('tab', { name: 'Today' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2000);
  await page.getByLabel('Feedback batch').selectOption({ label: batch }); await wait(1200);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2000);
  await page.getByRole('button', { name: 'Start recording' }).click(); await wait(secs * 1000);
}
export async function stopAndWait({ page, wait, texts }) {
  const t0 = Date.now();
  await page.getByRole('button', { name: /Stop recording/ }).click();
  for (let i = 0; i < 90; i++) { await wait(1000); const t = await texts(); if (!/Saving your recording|Making|Transcrib|Splitting|Working/i.test(t)) break; }
  return Date.now() - t0;
}
