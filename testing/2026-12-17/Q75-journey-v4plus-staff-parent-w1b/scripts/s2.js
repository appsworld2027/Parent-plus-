const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q75-owner@example.test');await p.waitForTimeout(4000);
console.log('TODAY',(await L.body(p)));await L.btns(p);
await L.goTab(p,'Students');console.log('STUD',await L.body(p));await L.btns(p);
await L.goTab(p,'Schedule');console.log('SCHED',await L.body(p));await L.btns(p);
await b.close();})().catch(e=>console.error(e.message));
