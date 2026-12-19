export default async function(S,log){ const L=S.L; const o=await S.mk('owner2',{viewport:{width:1280,height:800}}); const p=o.page;
 const t0=Date.now(); await L.signin(p,S.email.owner,S.pw.owner); await p.getByText('☰',{exact:true}).first().waitFor({timeout:30000}); await L.settle(p); log('signin ms',Date.now()-t0);
 const t=await L.texts(p,12000); const i=t.indexOf('Attendance alerts'); log('ALERTS',i<0?'NONE':t.slice(i,i+400)); await L.shot(p,'attendance-patterns-X-006','01-second-device-1280');
 await p.getByRole('tab',{name:/Students/}).click(); await L.settle(p); await p.waitForTimeout(1500); await p.getByText('Ria Test',{exact:true}).first().click(); await p.waitForTimeout(4000); await L.settle(p);
 const r=await L.texts(p,16000); const s=r.indexOf('Safety and health note'), c=r.indexOf('Ria Test · December');
 log('SAFETY',r.slice(s,s+200),'value',await p.getByLabel('Safety and health note').inputValue()); log('CARD',r.slice(c,c+900));
 log('IMGS',JSON.stringify(await p.locator('img').evaluateAll(is=>is.map(i=>i.src.slice(0,80)))));
 await L.shot(p,'safety-notes-X-010','02-second-device'); log(JSON.stringify(p.__log).slice(0,600)); }
