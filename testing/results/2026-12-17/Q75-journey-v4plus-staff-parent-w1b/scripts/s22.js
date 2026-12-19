const L=require('./lib2');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q75-coach@example.test');await p.waitForTimeout(12000);
let t=await L.body(p);let i=t.indexOf('Announce to a batch');console.log('ANN-before',t.slice(i,i+300));
await p.getByRole('textbox',{name:'Announcement message'}).fill('QA Q75 test: Class is on as planned. Bring pencils.');
await p.getByRole('button',{name:'Post announcement'}).click();await p.waitForTimeout(5000);
t=await L.body(p);i=t.indexOf('Announce to a batch');console.log('ANN-after',t.slice(i,i+500));console.log('ALERT',await L.alerts(p));await L.shot(p,'AS8','coach-announce');
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));
