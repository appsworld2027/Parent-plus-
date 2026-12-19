const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(3000);await L.openStaff(p);
await p.getByLabel('Staff email').fill('qa-q70-coach@example.test');await p.getByRole('radio',{name:'Role Coach'}).click();await p.getByRole('checkbox',{name:'Batch Maths Grade 6'}).first().click();await p.getByRole('button',{name:'Add person',exact:true}).click();await p.waitForTimeout(3000);
console.log('COACH',await L.alerts(p),(await L.body(p)).slice(100,800));await L.shot(p,'e10','coach-added');console.log(w);
await b.close();})();
