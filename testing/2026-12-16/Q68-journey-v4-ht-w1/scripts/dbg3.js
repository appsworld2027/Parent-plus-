const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(3500);console.log((await L.body(p)).slice(0,2500));
await L.goTab(p,'Schedule');await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(1500);console.log('ADDCLASS',await L.body(p));await L.btns(p);
await b.close();})();
