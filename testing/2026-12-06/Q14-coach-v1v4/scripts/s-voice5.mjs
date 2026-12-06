import { record, stopAndWait } from './voicehelp.mjs';
export default async (h) => {
  const { page, shot, texts, controls, wait, net } = h;
  await wait(2000);
  await record(h, 4);
  const ms = await stopAndWait(h); console.log('stop->review', ms);
  console.log('textareas', await page.locator('textarea').evaluateAll(es => es.map(e => e.getAttribute('aria-label') + '=' + e.value.slice(0, 80))));
  const ap = page.getByRole('button', { name: 'Send to parents' });
  console.log('approve before assign: disabled', await ap.isDisabled(), await ap.getAttribute('aria-disabled'));
  let n1 = net.length;
  await ap.click({ force: true }); await wait(1500);
  console.log('approve-before-assign writes', net.slice(n1).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`));
  await shot('coach-w1-voice-feedback-V4-S-21', '01-approve-blocked-unassigned', 'Approve and send in app');
  await page.getByRole('button', { name: 'Assign note 1 to Ria' }).click(); await wait(1500);
  await shot('coach-w1-voice-feedback-V4-S-20', '06-assigned-ria');
  console.log('=== AFTER ASSIGN\n' + (await texts()).slice(200, 2500));
  console.log((await controls()).filter(c => !/tab\]|Dec/.test(c)).join('\n'));
};
