const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Create a batch'}).click();await p.waitForTimeout(1500);
await p.getByLabel('Batch name').fill('Maths Grade 6');await p.getByLabel('Room or location').fill('Room 1');await p.getByLabel('Monthly fee').fill('1200');await p.getByRole('button',{name:'Save batch'}).click();await p.waitForTimeout(3000);console.log(await L.body(p));await L.btns(p);await L.shot(p,'e3','saved');console.log(w);
await b.close();})();
