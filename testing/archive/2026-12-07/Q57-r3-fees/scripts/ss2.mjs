export default async function({page,L,log}){
  const p=page; const exp=(pat)=>p.route(pat,r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
  await p.waitForTimeout(3000); await L.openFees(p); await p.waitForTimeout(2000);
  await p.getByRole('button',{name:'Jan',exact:true}).click().catch(()=>{}); await p.waitForTimeout(2500);
  await p.getByRole('button',{name:/Open invoice for Vihaan Test|Open invoice for Aarav Test/}).first().click(); await p.waitForTimeout(2500);
  log('btns '+JSON.stringify((await L.buttons(p)).slice(0,16)));
  await p.getByRole('button',{name:'Record manual payment',exact:true}).click(); await p.waitForTimeout(1200);
  await p.getByLabel('Amount received (₹)').fill('100'); 
  await p.getByRole('button',{name:/Review manual payment/}).click(); await p.waitForTimeout(1500);
  await exp('**/rest/v1/rpc/**'); await exp('**/auth/v1/token*');
  await p.getByRole('button',{name:/Confirm fee save/}).click(); await p.waitForTimeout(6000);
  log('SESSION-EXPIRED payment: '+(await L.text(p,1800)).replace(/\n/g,' | ').slice(0,500)); await L.shot(p,'core-fees-X-026','01-expired-record-payment');
  await p.unroute('**/rest/v1/rpc/**'); await p.unroute('**/auth/v1/token*');
}
