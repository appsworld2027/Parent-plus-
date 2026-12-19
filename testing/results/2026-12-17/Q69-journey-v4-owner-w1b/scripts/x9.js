const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q69-coacha@example.test`);await L.ready(p);await p.waitForTimeout(4000);
await p.getByRole('button',{name:/Junior Skating.*Attendance|Attendance.*Junior/}).first().click().catch(async()=>{await L.goTab(p,'Schedule');await p.waitForTimeout(6000);await p.getByRole('button',{name:/Open attendance for Junior Skating/}).click();});
await p.waitForTimeout(5000);
console.log((await L.body(p)).slice(0,1800));await L.btns(p);await L.shot(p,'x9','att');
await b.close();})().catch(e=>console.log('ERR',e.message))
