import { record } from './voicehelp.mjs';
export default async (h) => {
  const { page, shot, texts, wait, net } = h;
  await wait(2000);
  await record(h, 1);
  await wait(170000);
  console.log('at ~171s', (await texts()).match(/Recording[^\n]*/)?.[0]);
  await shot('coach-w1-voice-feedback-V4-S-25', '01-at-171s');
  await wait(14000);
  const t = await texts();
  console.log('at ~185s', t.match(/Recording[^\n]*/)?.[0], 'stopBtn', await page.getByRole('button', { name: /Stop recording/ }).count(), t.slice(150, 600));
  await shot('coach-w1-voice-feedback-V4-S-25', '02-at-185s');
  for (let i = 0; i < 30; i++) { await wait(1000); if (/Review your voice note|could not/i.test(await texts())) break; }
  await shot('coach-w1-voice-feedback-V4-S-25', '03-after-cap');
  console.log('after cap', (await texts()).slice(150, 500));
  if (await page.getByRole('button', { name: 'Discard recording and draft' }).count()) { await page.getByRole('button', { name: 'Discard recording and draft' }).click(); await wait(4000); }
};
