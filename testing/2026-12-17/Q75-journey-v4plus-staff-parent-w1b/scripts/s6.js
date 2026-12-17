const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q75-coach@example.test');await p.waitForTimeout(6000);
await p.getByRole('button',{name:'Make it yours'}).click();await p.waitForTimeout(2500);console.log('MIY',await L.body(p));await L.btns(p);await L.shot(p,'explore','coach-miy');
await p.goBack().catch(()=>{});await p.waitForTimeout(1500);
console.log('after back',(await L.body(p)).slice(0,200));
await b.close();})().catch(e=>console.error(e.message));
