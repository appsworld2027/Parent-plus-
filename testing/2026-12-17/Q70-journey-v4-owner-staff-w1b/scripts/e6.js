const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(3000);
await p.getByRole('tab',{name:/Schedule/}).click();await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(1500);console.log(await L.body(p));await L.btns(p);await L.shot(p,'e6','addclass');
await b.close();})();
