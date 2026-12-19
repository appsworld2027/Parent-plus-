const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'A little look at your coaching world'}).click();await p.waitForTimeout(2500);console.log('INS',await L.body(p));await L.btns(p);await L.shot(p,'Q73-ex','insights');
await p.getByRole('button',{name:'Explore possibilities'}).click();await p.waitForTimeout(2500);console.log('GROW',await L.body(p));await L.btns(p);await L.shot(p,'Q73-ex','growth');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
