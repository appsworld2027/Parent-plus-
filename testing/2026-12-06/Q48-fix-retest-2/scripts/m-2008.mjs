export default async function({page,L,log}){
  const T=async(re)=>{ const t=await L.text(page,6000); return t.split('\n').filter(l=>re.test(l)).join(' | '); };
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Open invoice for Ria Sen'}).click(); await page.waitForTimeout(3000);
  log('BEFORE: '+await T(/Balance|Pay by UPI|upi:/));
  await page.getByLabel('Credit amount in rupees').fill('200'); await page.getByLabel('Credit reason').fill('Missed class goodwill (QA retest)');
  await page.getByRole('button',{name:'Issue credit note'}).click(); await page.waitForTimeout(1500);
  const c=page.getByRole('button',{name:'Confirm fee save'}); if(await c.count()) await c.click(); await page.waitForTimeout(5000);
  log('AFTER CREDIT (no reopen): '+await T(/Balance|Pay by UPI|upi:/));
  log('SHOT '+await L.shot(page,'QA-DEF-2008','after-credit'));
}
