export default async function({ctx,page,L,log}){
  const p=page; const con=[]; p.on('console',m=>{ if(['error','warning'].includes(m.type())) con.push(m.text().slice(0,160)); });
  const fail=(pat,status=500)=>p.route(pat,r=>r.fulfill({status,contentType:'application/json',body:'{"message":"injected QA fault"}'}));
  // fees list load failure
  await fail('**/rest/v1/fee_invoice_balances*'); await fail('**/rest/v1/rpc/*fee*'); await p.getByRole('tab',{name:'Fees',exact:true}).click(); await p.waitForTimeout(12000);
  let t=await L.text(p,2500); log('FEES LOAD FAIL: '+t.replace(/\n/g,' | ').slice(60,520)); await L.shot(p,'fee-reminders-X-012','01-fees-load-failed'); await L.shot(p,'fee-receipts-X-021','01-failure-reference');
  log('retry btn: '+await p.getByRole('button',{name:/Retry|Refresh fees|Try again/}).count());
  await p.unroute('**/rest/v1/fee_invoice_balances*'); await p.unroute('**/rest/v1/rpc/*fee*'); await p.getByRole('button',{name:/Retry|Refresh fees|Try again/}).first().click().catch(()=>{}); await p.waitForTimeout(6000); t=await L.text(p,2500); log('AFTER RETRY: '+t.replace(/\n/g,' | ').slice(60,360));
  // timeout/delay: slow response
  await p.route('**/rest/v1/fee_invoice_balances*',async r=>{ await new Promise(x=>setTimeout(x,20000)); r.continue(); }); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(9000); await p.getByRole('tab',{name:'Fees',exact:true}).click(); await p.waitForTimeout(4000); t=await L.text(p,2500); log('FEES SLOW (4s in): '+t.replace(/\n/g,' | ').slice(60,360)); await L.shot(p,'fee-reminders-X-012','02-fees-slow-loading'); await p.unroute('**/rest/v1/fee_invoice_balances*');
  log('console during faults: '+JSON.stringify(con.filter(x=>!/lock|deprecated/.test(x)).slice(0,6)));
  log('PII/secret check in console: '+con.some(x=>/eyJ|@example|Ria|Aarav|password/i.test(x)));
}
