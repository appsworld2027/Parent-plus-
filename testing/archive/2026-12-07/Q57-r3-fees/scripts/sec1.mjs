import fs from 'node:fs';
export default async function({browser,page,L,log,signIn}){
  let base=null,key=null; const sn=(p,o)=>p.on('request',r=>{ const u=r.url(); if(/\.supabase\.co\/rest\/v1\//.test(u)){ base=u.split('/rest/v1/')[0]; key=r.headers()['apikey']||key; const a=r.headers()['authorization']; if(a&&a.length>300) o.t=a.slice(7); } }); const oC={},oP={},oB={}; sn(page,oC);
  await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(6000);
  const tok=async(p)=>p.evaluate(()=>{ for(const k of Object.keys(localStorage)) if(/auth-token/.test(k)){ try{ return JSON.parse(localStorage.getItem(k)).access_token; }catch{} } return null; });
  const tCoach=oC.t;
  const c2=await browser.newContext({viewport:{width:390,height:844}}); const p2=await c2.newPage(); sn(p2,oP); await signIn(p2,'parent'); await p2.waitForTimeout(4000); const tParent=oP.t; await c2.close();
  const big=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach;
  const c3=await browser.newContext({viewport:{width:390,height:844}}); const p3=await c3.newPage(); sn(p3,oB); await p3.goto(L.BASE,{waitUntil:'domcontentloaded'}); await p3.getByLabel('Email address',{exact:true}).fill(big.email); await p3.getByLabel('Password',{exact:true}).fill(big.password); await p3.getByRole('button',{name:'Sign in',exact:true}).click(); await p3.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:90000}); await p3.waitForTimeout(5000); const tBig=oB.t; await c3.close();
  log('have tokens: coach='+!!tCoach+' parent='+!!tParent+' other-academy-coach='+!!tBig+' base='+!!base+' key='+!!key);
  const A='afe40642-62c2-473f-8120-e9a9e21acbcf', INV={ria:'c3d3684b-fadb-4146-b681-49cf18e5f575',kiara:'0681bfc0-ef3d-4e18-be48-a0bcc632a13f',void:'d28bb942-3c36-49f7-81da-9c55b67302e0'};
  const call=async(who,t,method,path,body)=>{ const h={apikey:key,'content-type':'application/json'}; if(t) h.authorization='Bearer '+t; else h.authorization='Bearer '+key; const r=await fetch(base+'/rest/v1/'+path,{method,headers:{...h,prefer:'return=representation'},body:body?JSON.stringify(body):undefined}); const tx=(await r.text()).slice(0,170).replace(/\s+/g,' '); log(`${who} ${method} ${path.slice(0,60)} -> ${r.status} ${tx}`); return r.status; };
  const who={anon:null,parent:tParent,otherCoach:tBig,owner:tCoach};
  for(const [n,t] of Object.entries(who)){ await call(n,t,'GET',`fee_invoices?academy_id=eq.${A}&select=id,amount_paise`); }
  for(const [n,t] of Object.entries(who)){ if(n==='owner') continue; await call(n,t,'POST','rpc/record_manual_fee_payment',{target_academy:A,target_invoice:INV.ria,payment_request:crypto.randomUUID(),payment_amount:100,payment_date:'2026-12-07',payment_method:'cash',payment_reference:''}); }
  for(const [n,t] of Object.entries(who)){ if(n==='owner') continue; await call(n,t,'POST','rpc/void_fee_invoice',{target_academy:A,target_invoice:INV.kiara,correction_reason:'probe'}); }
  log('-- owner bad input'); for(const amt of [-5,0,'abc',100000000]) await call('owner',tCoach,'POST','rpc/record_manual_fee_payment',{target_academy:A,target_invoice:INV.ria,payment_request:crypto.randomUUID(),payment_amount:amt,payment_date:'2026-12-07',payment_method:'cash',payment_reference:''});
  await call('owner',tCoach,'POST','rpc/record_manual_fee_payment',{target_academy:A,target_invoice:INV.ria,payment_request:crypto.randomUUID(),payment_amount:100,payment_date:'2026-13-45',payment_method:'cash',payment_reference:''});
  log('-- owner on voided invoice'); await call('owner',tCoach,'POST','rpc/record_manual_fee_payment',{target_academy:A,target_invoice:INV.void,payment_request:crypto.randomUUID(),payment_amount:100,payment_date:'2026-12-07',payment_method:'cash',payment_reference:''});
  log('-- SC-022 owner edit/delete issued invoice'); await call('owner',tCoach,'PATCH',`fee_invoices?id=eq.${INV.ria}`,{amount_paise:1});
  await call('owner',tCoach,'PATCH',`fee_invoices?id=eq.${INV.ria}`,{student_name:'Renamed Test'}); await call('owner',tCoach,'DELETE',`fee_invoices?id=eq.${INV.ria}`);
}
