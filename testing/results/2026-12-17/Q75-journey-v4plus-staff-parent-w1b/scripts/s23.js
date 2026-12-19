const L=require('./lib2');
(async()=>{const b=await L.launch();
for(const em of ['coach','owner']){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q75-${em}@example.test`);await p.waitForTimeout(12000);
await p.getByRole('button',{name:'Batch Drawing batch'}).click();await p.waitForTimeout(2500);
let t=await L.body(p);let i=t.indexOf('Announce to a batch');console.log(em,'ANN-sel',t.slice(i,i+400));
await p.getByRole('textbox',{name:'Announcement message'}).fill('QA Q75 test: Class is on as planned. Bring pencils.');
const pb=p.getByRole('button',{name:'Post announcement'});console.log(em,'disabled?',await pb.getAttribute('aria-disabled'));
await pb.click();await p.waitForTimeout(5000);
t=await L.body(p);i=t.indexOf('Announce to a batch');console.log(em,'ANN-after',t.slice(i,i+500));console.log('ALERT',await L.alerts(p));await L.shot(p,'AS8',em+'-announce2');
console.log(JSON.stringify(w));await c.close();}
await b.close();})().catch(e=>console.error(e.message));
