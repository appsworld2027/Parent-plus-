const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(9000);await L.goTab(p,'Schedule');await p.waitForTimeout(2500);await L.btns(p);
await b.close();})();
