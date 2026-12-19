export default async ({ page, shot, texts, controls, wait, net }) => {
  await wait(2500);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2500);
  await shot('coach-w1-voice-feedback-V4-S-20', '01-speak-open');
  console.log('=== VOICE\n' + (await texts()).slice(0, 2500));
  console.log((await controls()).join('\n'));
};
