export default async function({page,L,log}){
  const p=page; const exp=(pat)=>p.route(pat,r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
  await p.waitForTimeout(3000); await L.openFees(p); await p.getByRole('button',{name:'Create monthly invoices',exact:true}).click(); await p.waitForTimeout(1500);
  await p.getByRole('button',{name:'Create these invoices',exact:true}).click(); await p.waitForTimeout(1200);
  await exp('**/rest/v1/rpc/**'); await exp('**/auth/v1/token*'); await p.getByRole('button',{name:/Confirm fee save/}).click(); await p.waitForTimeout(6000);
  log('SESSION-EXPIRED create invoices: '+(await L.text(p,1500)).replace(/\n/g,' | ').slice(0,420)); await L.shot(p,'core-fees-X-026','01-expired-create-invoice');
  await p.unroute('**/rest/v1/rpc/**'); await p.unroute('**/auth/v1/token*');
}
