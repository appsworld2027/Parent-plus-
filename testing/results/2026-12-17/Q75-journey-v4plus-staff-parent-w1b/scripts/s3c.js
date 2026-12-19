const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q75-owner@example.test');await p.waitForTimeout(4000);
for(const [n,bt] of [['Aarav','Drawing batch'],['Meera','Drawing batch'],['Kabir','Drawing batch'],['Zoya','Owner Only Batch']]){
await L.goTab(p,'Students');
await p.getByRole('button',{name:/^Add a student$/}).first().click();await p.getByLabel('Student name').waitFor({timeout:15000});
await p.getByLabel('Student name').fill(n);
await p.getByRole('checkbox',{name:new RegExp(bt)}).first().click().catch(async e=>{await p.getByText('[ ] '+bt).click();});
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(3500);console.log(n,(await L.body(p)).slice(0,200));}
await L.goTab(p,'Students');console.log('STUD',(await L.body(p)).slice(0,600));
console.log(await L.addClass(p,'Drawing batch','2026-12-17','22:00','23:00'));
await b.close();})().catch(e=>console.error(e.message));
