const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await p.goto(L.BASE+'/');await p.waitForTimeout(6000);console.log(await L.body(p));await L.btns(p);await L.shot(p,'dbg','home');await b.close();})().catch(e=>{console.error(e.message)});
