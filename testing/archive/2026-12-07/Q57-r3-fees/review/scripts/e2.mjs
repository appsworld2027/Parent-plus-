export default async function({page,L,log}){
  await page.getByRole('button',{name:'Edit student details',exact:true}).click(); await page.waitForTimeout(1500);
  log(JSON.stringify(await page.locator('input:visible').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'|'+e.value))));
  const ph=page.getByLabel('Guardian phone',{exact:true}); await ph.fill('+1000000');
  const sv=page.getByRole('button',{name:/^Save/}).last(); log('btn '+await sv.innerText()); await sv.click(); await page.waitForTimeout(4000);
  log('after save: '+(await L.lines(page,/saved|Student|phone|invalid|valid/i,2000)).slice(0,6).join(' / '));
  await L.shot(page,'fee-reminders-X-003','R07-01-phone-saved');
  // open Nia's invoice
  await page.getByRole('tab',{name:'Fees',exact:true}).click({force:true}); await page.waitForTimeout(3000);
  const bf=page.getByRole('button',{name:'Back to fees',exact:true}); if(await bf.count()) await bf.first().click().catch(()=>{});
  await page.getByRole('button',{name:'Dec',exact:true}).click().catch(()=>{}); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:/Open invoice for Nia/}).first().click(); await page.waitForTimeout(2500);
  log('invoice: '+(await L.lines(page,/phone|Remind|Overdue|Due/i,2000)).join(' / '));
  await L.shot(page,'fee-reminders-X-003','R07-02-invoice-reminder');
}
