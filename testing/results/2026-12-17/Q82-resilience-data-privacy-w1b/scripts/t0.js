const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await p.goto(L.BASE+'/');await p.waitForTimeout(6000);console.log(p.url(),await L.body(p));
await b.close();})();
