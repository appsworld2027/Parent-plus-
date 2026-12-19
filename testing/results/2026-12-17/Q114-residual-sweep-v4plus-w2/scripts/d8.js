const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const t0=Date.now();await L.parentIn(p,'qa-q114-parent@example.test');console.log('signin secs',(Date.now()-t0)/1000);
console.log((await L.body(p)).slice(0,500));console.log(JSON.stringify(w));await L.shot(p,'dbg','par');await b.close();})().catch(e=>{console.error(e.message)});
