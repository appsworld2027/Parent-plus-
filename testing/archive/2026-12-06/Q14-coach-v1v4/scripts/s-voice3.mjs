export default async ({ page, shot, texts, controls, wait, net }) => {
  await wait(2500);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2000);
  await page.getByLabel('Feedback batch').selectOption({ label: 'QA Clay Juniors' }); await wait(1200);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2000);
  await page.getByRole('button', { name: 'Start recording' }).click(); await wait(5000);
  await shot('coach-w1-voice-feedback-V4-S-20', '04-recording');
  console.log('=== RECORDING\n' + (await texts()).slice(0, 900));
  console.log((await controls()).filter(c => !/tab\]|Dec/.test(c)).join('\n'));
  const stop = page.getByRole('button', { name: /Stop/ }).first();
  const n0 = net.length; const t0 = Date.now();
  await stop.click();
  for (let i = 0; i < 90; i++) { await wait(1000); const t = await texts(); if (!/Saving your recording|Making|Transcrib|Splitting|Working/i.test(t)) break; if (i % 10 === 9) console.log('wait', i, t.match(/Start recording[\s\S]{0,200}/)?.[0]); }
  console.log('stop->drafts ms', Date.now() - t0);
  console.log('writes', net.slice(n0).map(n => `${n.m} ${n.u} ${n.s} ${n.ms}ms`));
  await shot('coach-w1-voice-feedback-V4-S-20', '05-drafts');
  console.log('=== DRAFTS\n' + (await texts()).slice(0, 3500));
  console.log((await controls()).filter(c => !/tab\]|Dec/.test(c)).join('\n'));
};
