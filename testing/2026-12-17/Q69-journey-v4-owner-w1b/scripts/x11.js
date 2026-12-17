const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q69-ownera@example.test`);await L.ready(p);
await L.goTab(p,'Schedule');await p.waitForTimeout(6000);
await p.getByRole('button',{name:/Cancel class Evening Rink/}).click();await p.waitForTimeout(2500);
console.log('CANCEL',(await L.body(p)).slice(100,1500));await L.btns(p);await L.shot(p,'x11','cancel');
await p.getByRole('button',{name:/Go back|Back to classes/}).first().click().catch(()=>{});await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Holidays'}).click();await p.waitForTimeout(3000);
console.log('HOL',(await L.body(p)).slice(100,1500));await L.btns(p);await L.shot(p,'x11','hol');
await b.close();})().catch(e=>console.log('ERR',e.message))
