const TXT = process.env.TXT || 'Ria mixed blue and yellow to make green today. Aarav shared the brushes with everyone. Kiara stayed focused on her clay pot. Vihaan followed every step of the drawing.';
const ID = process.env.ID || 'coach-w1-voice-feedback-V4-S-20';
export default async ({ page, shot, texts, controls, wait, net }) => {
  await wait(2500);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2000);
  await page.getByLabel('Feedback batch').selectOption({ label: 'QA Clay Juniors' }); await wait(1200);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(2000);
  await page.getByRole('button', { name: 'Type instead' }).click(); await wait(1500);
  await shot(ID, '10-type-instead');
  console.log('=== TYPE\n' + (await texts()).slice(0, 1200));
  console.log((await controls()).filter(c => !/tab\]|Dec/.test(c)).join('\n'));
  const ta = page.locator('textarea').first();
  await ta.fill(TXT);
  const btns = (await controls()).filter(c => /Make|draft|Split|Continue|Done/i.test(c)); console.log('btns', btns);
  const go = page.getByRole('button', { name: /Make drafts|Split|Make|Continue/ }).first();
  const n0 = net.length; const t0 = Date.now();
  await go.click();
  for (let i = 0; i < 60; i++) { await wait(1000); const t = await texts(); if (/Review your voice note|could not|Try again/i.test(t)) break; }
  console.log('->review ms', Date.now() - t0, net.slice(n0).map(n => `${n.m} ${n.u} ${n.s} ${n.ms}ms`));
  await wait(1000);
  await shot(ID, '11-review');
  console.log('=== REVIEW\n' + (await texts()).slice(0, 3000));
  console.log((await controls()).filter(c => !/tab\]|Dec/.test(c)).join('\n'));
  if (process.env.APPROVE) {
    const ap = page.getByRole('button', { name: 'Send to parents' });
    console.log('approve disabled?', await ap.isDisabled(), await ap.getAttribute('aria-disabled'));
    const n1 = net.length;
    await ap.dblclick(); await wait(5000);
    console.log('approve writes', net.slice(n1).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s} ${n.ms}ms`));
    await shot(ID, '12-after-approve');
    console.log('=== AFTER\n' + (await texts()).slice(0, 1500));
  }
};
