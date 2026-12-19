const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);await p.goto(L.BASE+'/');await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Explore interface preview'}).click();await p.waitForTimeout(3000);
console.log((await L.body(p)).slice(0,1800));await L.btns(p);await L.shot(p,'Q77-X-01','explore');console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));
