const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(4000);
console.log('FB',await L.body(p));await L.btns(p);await L.shot(p,'Q73-ex','local-feedback');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
