const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.newCoach(p,'qa-q115-coach@example.test','Ananya Rao','Ananya Art Studio');
console.log(await L.body(p));await L.btns(p);await L.shot(p,'s0','today');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
