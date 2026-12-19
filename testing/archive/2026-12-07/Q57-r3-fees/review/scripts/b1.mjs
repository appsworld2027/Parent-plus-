export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click({force:true}); await page.waitForTimeout(1500);
  // fee-reminders-X-012: fault on fee reads
  const h=r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'});
  await page.route('**/rest/v1/fee_invoice*',h); await page.route('**/rest/v1/rpc/*fee*',h);
  await page.getByRole('tab',{name:'Fees',exact:true}).click({force:true}); await page.waitForTimeout(12000);
  log('FAULT fees: '+(await L.text(page,500)).replace(/\n/g,' | ')); await L.shot(page,'fee-reminders-X-012','R03-01-fees-fault');
  await page.unroute('**/rest/v1/fee_invoice*'); await page.unroute('**/rest/v1/rpc/*fee*');
  const r=page.getByRole('button',{name:/Retry|Refresh fees/}).first(); await r.click().catch(()=>{}); await page.waitForTimeout(6000);
  log('RECOVER: '+(await L.text(page,400)).replace(/\n/g,' | ')); await L.shot(page,'fee-reminders-X-012','R03-02-recovered');
  // 5703/5708/X-053: fee plan
  await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(3000);
  log(JSON.stringify(await L.buttons(page)));
  const amt=page.getByPlaceholder(/New monthly fee/); const dt=page.locator('input').nth(3);
  log('inputs: '+JSON.stringify(await page.locator('input').evaluateAll(es=>es.map(e=>e.placeholder+'='+e.value))));
}
