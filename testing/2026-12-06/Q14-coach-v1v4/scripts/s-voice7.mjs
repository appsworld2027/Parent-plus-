import { record, stopAndWait } from './voicehelp.mjs';
const w = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async (h) => {
  const { page, shot, texts, controls, wait, net } = h;
  await wait(2000);
  // S-23 cross-child mention in Ria's note
  await record(h, 3); await stopAndWait(h);
  await page.getByRole('button', { name: 'Assign note 1 to Ria' }).click(); await wait(1000);
  await page.getByLabel('Note for Ria').fill('Ria made a bowl, unlike Aarav who found it hard.');
  let n0 = net.length;
  await page.getByRole('button', { name: 'Send to parents' }).click(); await wait(3500);
  console.log('S-23 writes', w(net, n0));
  console.log('S-23 msg', (await texts()).match(/[^\n]*(Remove|names|Aarav)[^\n]*/g)?.slice(0, 6));
  await shot('coach-w1-voice-feedback-V4-S-23', '01-cross-child-send', 'Send to parents');
  // possessive variant
  await page.getByLabel('Note for Ria').fill('Ria borrowed Aarav’s brush.').catch(() => {});
  n0 = net.length; await page.getByRole('button', { name: 'Send to parents' }).click().catch(() => {}); await wait(3000);
  console.log('S-23 possessive writes', w(net, n0), (await texts()).match(/[^\n]*(Remove|Approved|Sent to)[^\n]*/g)?.slice(0, 4));
  await shot('coach-w1-voice-feedback-V4-S-23', '02-possessive');
  // empty note (S-20 N1)
  if (await page.getByLabel('Note for Ria').count()) {
    await page.getByLabel('Note for Ria').fill('');
    n0 = net.length; await page.getByRole('button', { name: 'Send to parents' }).click({ force: true }); await wait(2500);
    console.log('S-20 empty writes', w(net, n0), (await texts()).match(/[^\n]*(nothing|empty|Write|Remove|Approved)[^\n]*/gi)?.slice(0, 5));
    await shot('coach-w1-voice-feedback-V4-S-20', '08-empty-note-send');
    // discard all
    n0 = net.length; await page.getByRole('button', { name: 'Discard recording and draft' }).click(); await wait(2500);
    console.log('discard writes', w(net, n0), (await texts()).slice(150, 700));
    await shot('coach-w1-voice-feedback-X-013', '01-discard-all');
  }
  // S-24 offline at stop
  await record(h, 3);
  await page.context().setOffline(true);
  n0 = net.length;
  await page.getByRole('button', { name: /Stop recording/ }).click(); await wait(12000);
  console.log('S-24 offline', (await texts()).slice(150, 900));
  await shot('coach-w1-voice-feedback-V4-S-24', '01-offline-at-stop');
  console.log((await controls()).filter(c => !/tab\]|Dec/.test(c)).join('\n'));
  await page.context().setOffline(false); await wait(4000);
  const retry = page.getByRole('button', { name: /Try again|back online|Retry/ }).first();
  if (await retry.count()) { await retry.click(); await wait(10000); }
  console.log('S-24 after online', w(net, n0), (await texts()).slice(150, 900));
  await shot('coach-w1-voice-feedback-V4-S-24', '02-after-reconnect');
};
