const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.newCoach(p,'qa-q114-coach@example.test','Q114 Coach','QA-Q114 Fictional Academy');
console.log(await L.body(p));await L.btns(p);console.log(JSON.stringify(w));
await L.shot(p,'Q114-setup','today');await b.close();})().catch(e=>{console.error(e.message)});
