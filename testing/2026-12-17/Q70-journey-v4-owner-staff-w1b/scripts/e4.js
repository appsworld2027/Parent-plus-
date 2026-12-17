const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Create a batch'}).click();await p.waitForTimeout(1500);
await p.getByLabel('Batch name').fill('Drawing Evening');await p.getByLabel('Room or location').fill('Room 2');await p.getByLabel('Monthly fee').fill('900');await p.getByRole('button',{name:'Save batch'}).click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Add new student to this batch'}).click();await p.waitForTimeout(1500);console.log(await L.body(p));await L.btns(p);await L.shot(p,'e4','addstudent');
await b.close();})();
