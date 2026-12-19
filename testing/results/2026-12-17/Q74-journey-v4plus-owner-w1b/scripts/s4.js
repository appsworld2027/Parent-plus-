const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q74-owner@example.test');await p.waitForTimeout(5000);
console.log('TODAY',await L.body(p));
await L.shot(p,'Q74-setup','today2');
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1500);
console.log('MENU',await L.body(p));await L.btns(p);await L.shot(p,'Q74-setup','menu');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
