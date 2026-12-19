const L=require('./lib2');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.parentIn(p,'qa-q75-parenta@example.test');await p.waitForTimeout(6000);
let t=await L.body(p);console.log('HOME',t);await L.btns(p);await L.shot(p,'PA4','parenta-home');
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));
