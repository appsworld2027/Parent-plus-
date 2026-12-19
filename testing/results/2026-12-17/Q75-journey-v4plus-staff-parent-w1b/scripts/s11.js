const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q75-coach@example.test');await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(15000);
console.log(await L.body(p));await L.btns(p);await L.shot(p,'explore','coach-feedback');
console.log(JSON.stringify(w));
await b.close();})().catch(e=>console.error(e.message));
