import { record } from './voicehelp.mjs';
const w = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async (h) => {
  const { page, shot, texts, controls, wait, net } = h;
  await wait(2000);
  await record(h, 3);
  await page.context().setOffline(true);
  const n0 = net.length;
  await page.getByRole('button', { name: /Stop recording/ }).click(); await wait(12000);
  console.log('S-24 offline', (await texts()).slice(150, 900));
  await shot('coach-w1-voice-feedback-V4-S-24', '01-offline-at-stop');
  console.log((await controls()).filter(c => !/tab\]|Dec/.test(c)).join('\n'));
  await page.context().setOffline(false); await wait(5000);
  console.log('S-24 back online (no tap)', w(net, n0), (await texts()).slice(150, 700));
  const retry = page.getByRole('button', { name: /Try again|back online|Retry/ }).first();
  if (await retry.count()) { console.log('retry button found'); await retry.click(); for (let i = 0; i < 30; i++) { await wait(1000); if (/Review your voice note/.test(await texts())) break; } }
  console.log('S-24 after retry', w(net, n0), (await texts()).slice(150, 800));
  await shot('coach-w1-voice-feedback-V4-S-24', '02-after-reconnect');
  if (await page.getByRole('button', { name: 'Discard recording and draft' }).count()) { await page.getByRole('button', { name: 'Discard recording and draft' }).click(); await wait(5000); console.log('discarded; screen:', (await texts()).slice(100, 500)); await shot('coach-w1-voice-feedback-X-013', '02-after-discard'); }
};
