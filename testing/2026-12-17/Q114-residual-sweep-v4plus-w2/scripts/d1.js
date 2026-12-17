const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(4000);
console.log(await L.body(p));await L.btns(p);console.log(JSON.stringify(w));await L.shot(p,'dbg','si');await b.close();})().catch(e=>{console.error(e.message)});
