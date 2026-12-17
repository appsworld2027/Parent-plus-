const L=require('./lib2');
(async()=>{const b=await L.launch();
for(const em of ['coach']){const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q75-${em}@example.test`);await p.waitForTimeout(16000);
let t=await L.body(p);let i=t.indexOf('Messages');console.log(em,'NEEDS',t.slice(i,i+700));await L.shot(p,'PA4',em+'-today-msgs');await c.close();}
await b.close();})().catch(e=>console.error(e.message));
