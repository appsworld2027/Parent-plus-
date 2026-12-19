const W = (net, n0) => net.slice(n0).filter(n => n.m !== 'GET').map(n => `${n.m} ${n.u} ${n.s}`);
export default async ({ page, shot, texts, controls, wait, net }) => {
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Tue, 8 Dec' }).click(); await wait(1200);
  await page.getByRole('button', { name: /^Attendance for QA Clay Juniors at 17:30/ }).click(); await wait(2500);
  await page.getByRole('button', { name: 'Class photos, videos and consent' }).click(); await wait(2500);
  const t = await texts(); const i = t.indexOf('Close class media'); console.log('=== MEDIA\n' + t.slice(t.indexOf('Class photos'), t.indexOf('Class photos') + 1500));
  console.log('options', await page.getByLabel('Student consent record').evaluate(s => [...s.options].map(o => o.text)));
  await shot('core-class-media-V4-S-26', '01-media-panel', 'Student consent record');
  await page.getByLabel('Student consent record').selectOption({ label: 'Aarav' }); await wait(1500);
  const t3 = await texts(); console.log('=== AFTER SELECT\n' + t3.slice(t3.indexOf('1. Record guardian'), t3.indexOf('1. Record guardian') + 1600));
  console.log((await controls()).filter(c => !/tab\]|present|late|absent|excused|Topic|Dec/.test(c)).join('\n'));
  await shot('core-class-media-V4-S-26', '02-consent-form', 'Student consent record');
  await page.getByLabel('Consenting guardian name').fill('Fictional Guardian A'); await page.getByLabel('Permission evidence or withdrawal note').fill('Fictional QA consent, 6 Dec');
  if(0)console.log('ALL', (await controls()).filter(c => /checkbox|switch|radio\]/.test(c) && !/present|late|absent|excused/.test(c)).join(' | ')); const tx0 = await texts(); if(0)console.log(tx0.slice(tx0.indexOf('Student consent record'), tx0.indexOf('Student consent record')+900)); if (!process.env.NOCONSENT) for (const n of ['Guardian permits class photos','Guardian permits sharing class media with parents','I confirm this records the guardian’s actual decision']) await page.getByRole('checkbox', { name: n }).click(); await wait(500); let n0 = net.length; await page.getByRole('button', { name: 'Save guardian permission' }).click({ timeout: 3000 }).catch(e => console.log('save disabled')); await wait(1000);
  console.log('consent writes', W(net, n0));
  const ctl = (await controls()).filter(c => !/tab\]|present|late|absent|excused|Topic|Dec|Draft|Preview|Reopen|Back to|history|Save attendance|Write feedback|Go back|needs you|support/.test(c)); console.log(ctl.join('\n'));
  const pick = async n => { const l = page.getByRole('checkbox', { name: `Media includes ${n}` }); if (await l.count()) { await l.click(); return true; } return false; };
  console.log('pick Aarav', await pick('Aarav'), 'pick Kiara', await pick('Kiara')); await page.getByRole('checkbox', { name: 'Everyone pictured is selected above' }).click(); await wait(1000);
  const ch = page.getByRole('button', { name: 'Choose consented class photo' });
  console.log('choose photo disabled with Kiara (no consent) selected:', await ch.isDisabled());
  const tx = await texts(); console.log(JSON.stringify(tx.split('\n').filter(l => /consent|permission|Kiara|cannot|blocked/i.test(l)).slice(0, 10)));
  await shot('core-class-media-V4-S-26', '03-child-without-consent-selected', 'Choose consented class photo');
  await pick('Kiara'); await wait(800); const ev = page.getByRole('checkbox', { name: 'Everyone pictured is selected above' }); console.log('everyone checked?', await ev.getAttribute('aria-checked'), 'aarav', await page.getByRole('checkbox', { name: 'Media includes Aarav' }).getAttribute('aria-checked')); if (await ev.getAttribute('aria-checked') !== 'true') await ev.click(); await wait(800);
  console.log('choose photo disabled with only Aarav:', await ch.isDisabled());
  if (!(await ch.isDisabled())) {
    n0 = net.length;
    const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null), ch.click()]);
    if (fc) { await fc.setFiles('/home/claude/q14scripts/fictional-class.png'); await wait(6000); }
    console.log('upload writes', W(net, n0), JSON.stringify((await texts()).split('\n').filter(l => /photo|uploaded|saved|Publish|private|Share/i.test(l)).slice(0, 8)));
    await shot('core-class-media-V4-S-26', '04-consented-photo-added', 'Choose consented class photo');
  }
};