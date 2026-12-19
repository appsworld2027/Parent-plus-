const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.parentIn(p,'qa-q114-parent@example.test');await p.waitForTimeout(3000);
console.log((await L.body(p)).slice(0,300));
if(await p.getByLabel('Your parent name').count()==0){console.log('already set up',(await L.body(p)).slice(0,1500));await b.close();return;}await p.getByLabel('Your parent name').fill('Q114 Guardian');await p.getByLabel('Family name').fill('Q114 Family');
await p.getByRole('button',{name:'Create my family workspace'}).click();await p.waitForTimeout(30000);
console.log('FAMILY:',await L.alerts(p),'|',(await L.body(p)).slice(0,1800));await L.btns(p);await L.shot(p,'PAR','family');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
