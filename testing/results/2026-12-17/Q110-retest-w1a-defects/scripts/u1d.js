const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q110-ownera@example.test');await p.waitForTimeout(5000);
console.log((await L.body(p)).slice(0,500));await L.shot(p,'Q110-dbg','today');await b.close();})();
