const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const t0=Date.now();await p.goto(L.BASE+'/');await p.waitForTimeout(3000);
console.log('first screen',Date.now()-t0);console.log(await L.body(p));await L.shot(p,'s0','first');await L.btns(p);
await b.close();})();
