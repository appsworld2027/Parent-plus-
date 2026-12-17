const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(3000);
console.log('FB',await L.body(p));await L.btns(p);await L.shot(p,'Q73-ex','feedback');
await p.goBack().catch(()=>{});
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1500);console.log('MENU',await L.body(p));await L.btns(p);
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
