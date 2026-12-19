const L=require('./lib');
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const ms=await L.signin2(p,'qa-q77-owner@example.test',80000);console.log('ms',ms);
console.log((await L.body(p)).slice(0,1200));
await L.shot(p,'Q77-setup-owner','after-signin');console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));
