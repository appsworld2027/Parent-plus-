const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(3000);
for(const t of ['Schedule','Post','Students','Fees']){await p.getByRole('tab',{name:new RegExp(t)}).click();await p.waitForTimeout(2500);console.log('=== '+t,await L.body(p));await L.shot(p,'explore','tab-'+t);}
await p.getByRole('button',{name:'☰'}).click().catch(e=>console.log('menu err'));await p.waitForTimeout(1500);console.log('=== MENU',await L.body(p));
await b.close();})();
