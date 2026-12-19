const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q75-owner@example.test');await p.waitForTimeout(4000);
// second batch
await p.getByRole('button',{name:'Create a batch'}).first().click();await p.waitForTimeout(1500);
await p.getByLabel('Batch name').fill('Owner Only Batch');await p.getByRole('button',{name:'Save batch'}).click();await p.waitForTimeout(4000);
console.log((await L.body(p)).slice(0,500));
for(const n of ['Aarav','Meera','Kabir']){await L.addStudent(p,n,['Drawing batch']);}
await L.addStudent(p,'Zoya',['Owner Only Batch']);
await L.goTab(p,'Students');console.log('STUD',(await L.body(p)).slice(0,800));
console.log(await L.addClass(p,'Drawing batch','2026-12-17','22:00','23:00'));
await b.close();})().catch(e=>console.error(e.message));
