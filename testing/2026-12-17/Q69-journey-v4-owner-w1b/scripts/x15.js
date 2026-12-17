const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const q=await c.newPage();const w=L.watch(q);
await L.signin(q,'qa-q69-parent1@example.test');await q.waitForTimeout(4000);
console.log('A',(await L.body(q)).slice(0,300));
await q.getByRole('link',{name:/Open Parent space/}).click();await q.waitForTimeout(8000);
console.log('B',(await L.body(q)).slice(0,500));console.log(JSON.stringify(w));
await b.close();})().catch(e=>console.log('ERR',e.message))
