const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-ownerb@example.test');await p.waitForTimeout(8000);console.log((await L.body(p)).slice(0,900));console.log(JSON.stringify(w));await L.shot(p,'e18','ownerb');await b.close();})();
