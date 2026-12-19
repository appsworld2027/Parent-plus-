const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.parentIn(p,'qa-q74-parenta@example.test');await p.waitForTimeout(3000);
await L.dumpAll(p,'P');await L.shot(p,'Q74-setup','parent-home');await b.close();})().catch(e=>{console.error(e.message)});
