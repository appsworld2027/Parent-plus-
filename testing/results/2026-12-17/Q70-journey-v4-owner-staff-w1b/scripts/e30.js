const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url();if((u.includes('/rpc/')||u.includes('/rest/v1/'))&&(r.request().method()!=='GET'||r.status()>=400))console.log(r.request().method(),r.status(),u.split('/v1/')[1].slice(0,60))});
await L.signin(p,`qa-q70-owner@example.test`);await p.waitForTimeout(10000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(8000);
await p.getByRole('button',{name:'View profile for Aarav Q70'}).click();await p.waitForTimeout(5000);
await p.getByLabel('Safety and health note').fill('Peanut allergy: keep an inhaler in the bag (QA fictional)');await p.getByRole('button',{name:'Save safety note'}).scrollIntoViewIfNeeded();await p.getByRole('button',{name:'Save safety note'}).click();await p.waitForTimeout(8000);
const t=await L.body(p);console.log(await L.alerts(p),t.slice(0,300), t.match(/.{0,100}Peanut.{0,100}/g));await L.shot(p,'e30','after');
await b.close();})();
