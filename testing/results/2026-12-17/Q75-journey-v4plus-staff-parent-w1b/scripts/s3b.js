const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q75-owner@example.test');await p.waitForTimeout(4000);
await L.goTab(p,'Students');console.log(await L.body(p));await L.btns(p);
await p.getByRole('button',{name:/^Add a student$/}).first().click();await p.waitForTimeout(1500);console.log(await L.body(p));await L.btns(p);
await b.close();})().catch(e=>console.error(e.message));
