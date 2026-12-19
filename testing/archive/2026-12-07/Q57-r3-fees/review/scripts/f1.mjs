export default async function({page,L,log}){
  await page.getByRole('button',{name:'Record manual payment',exact:true}).click().catch(()=>log('no rec btn')); await page.waitForTimeout(1500);
  log(JSON.stringify(await page.locator('input:visible').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'|'+e.value))));
  const amt=page.locator('input:visible').first(); await amt.fill('500');
  await page.getByRole('button',{name:'CASH',exact:true}).click().catch(()=>{});
  await page.route('**/rest/v1/rpc/record_manual_fee_payment*',r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
  await page.getByRole('button',{name:'Save receipt',exact:true}).click({force:true}); await page.waitForTimeout(2000);
  const c=page.getByRole('button',{name:/Confirm fee save/}); if(await c.count()) await c.first().click(); await page.waitForTimeout(4000);
  log('EXPIRED: '+(await L.lines(page,/save|sign|session|confirm|Reference/i,3000)).slice(0,6).join(' / '));
  await L.shot(page,'core-fees-X-026','R08-01-expired-payment');
  await page.unroute('**/rest/v1/rpc/record_manual_fee_payment*');
}
