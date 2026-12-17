const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.newCoach(p,'qa-q74-owner@example.test','QA Q74 Owner','QA Q74 Academy');
console.log(await L.body(p));await L.btns(p);console.log(JSON.stringify(w));
await L.shot(p,'Q74-setup','today');await b.close();})().catch(e=>{console.error(e.message)});
