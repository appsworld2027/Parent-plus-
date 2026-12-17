const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1200);console.log(await L.body(p));await L.btns(p);
await p.getByRole('button',{name:/Staff/}).first().click();await p.waitForTimeout(2500);console.log('STAFF',await L.body(p));await L.btns(p);await L.shot(p,'e8','staff');console.log(w);
await b.close();})();
