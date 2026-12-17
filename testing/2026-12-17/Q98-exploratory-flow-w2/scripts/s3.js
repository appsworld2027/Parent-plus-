const L=require('./lib');const {shot,body,goTab}=L;
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);
for(const t of ['Students','Schedule','Fees']){await goTab(p,t);await p.waitForTimeout(2000);console.log('=== '+t);console.log(await body(p));await L.btns(p);await shot(p,'setup','tab-'+t);}
console.log(w.errs,w.reqs);await b.close();})();
