const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(8000);
await L.goTab(p,'Post');await p.waitForTimeout(3000);console.log(await L.body(p));await L.btns(p);
await b.close();})();
