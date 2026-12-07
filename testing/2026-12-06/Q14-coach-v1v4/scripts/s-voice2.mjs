export default async ({ page, shot, texts, controls, wait, net }) => {
  await wait(2500);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2000);
  await page.getByLabel('Feedback batch').selectOption({ label: 'QA Clay Juniors' }); await wait(1500);
  await shot('coach-w1-voice-feedback-V4-S-20', '02-batch-chosen', 'Speak feedback');
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2500);
  await shot('coach-w1-voice-feedback-V4-S-20', '03-recorder');
  console.log('=== REC\n' + (await texts()).slice(0, 1800));
  console.log((await controls()).filter(c => !/tab\]|Dec/.test(c)).join('\n'));
  await wait(6000);
  await shot('coach-w1-voice-feedback-V4-S-20', '04-recording-6s');
  console.log('timer', (await texts()).match(/.{0,40}\d+ ?s.{0,40}/g)?.slice(0, 5));
};
