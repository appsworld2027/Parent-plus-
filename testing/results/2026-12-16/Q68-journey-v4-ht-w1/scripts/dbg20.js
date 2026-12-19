const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);
await L.goTab(p,'Fees');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Fee plan'}).click();await p.waitForTimeout(3000);console.log('PLAN',await L.body(p));await L.btns(p);
await b.close();})();
