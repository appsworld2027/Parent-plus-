const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q110-ownera@example.test');await p.waitForTimeout(4000);
console.log((await L.body(p)).slice(0,700));await L.shot(p,'Q110-u0','ownera-today');await L.btns(p);console.log(JSON.stringify(w));await b.close();})();
