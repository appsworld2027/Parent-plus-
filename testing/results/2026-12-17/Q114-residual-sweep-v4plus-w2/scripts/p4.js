const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.parentIn(p,'qa-q114-parent@example.test');await p.waitForTimeout(2000);
if(await p.getByRole('button',{name:'Add my first child'}).count()){
await p.getByRole('button',{name:'Add my first child'}).click();await p.waitForTimeout(1200);
await p.getByLabel('Child name').fill('Meera');
await p.getByRole('button',{name:'Save child'}).click();await p.waitForTimeout(6000);}
console.log('HOME:',(await L.body(p)).slice(0,1800));await L.btns(p);await L.shot(p,'PAR','home');
for(const t of ['Week','Together','Explore']){await p.getByRole('tab',{name:new RegExp(t)}).click().catch(async()=>await p.getByText(t,{exact:true}).last().click());await p.waitForTimeout(2000);console.log('=== ',t,(await L.body(p)).slice(0,1200));await L.btns(p);await L.shot(p,'PAR',t);}
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
