const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');console.log(await L.body(p));await L.shot(p,'e1','signedin');await L.btns(p);console.log(w);
await b.close();})();
