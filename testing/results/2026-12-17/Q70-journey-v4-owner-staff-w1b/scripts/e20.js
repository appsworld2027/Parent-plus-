const L=require('./lib');
(async()=>{const b=await L.launch();
{const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(9000);
await p.getByRole('tab',{name:/Fees/}).click();await p.waitForTimeout(6000);console.log('OWNERFEES',(await L.body(p)).slice(0,900));
await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(6000);console.log('CREATE',await L.alerts(p),(await L.body(p)).slice(0,1200));await L.btns(p);await L.shot(p,'e20','ownerfees');console.log(JSON.stringify(w.reqs));await c.close();}
{const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);await L.signin(p,'qa-q70-coach@example.test');await p.waitForTimeout(9000);
await L.menu(p,'Reports');await p.waitForTimeout(6000);console.log('COACHREPORTS',(await L.body(p)).slice(0,1200));await L.shot(p,'e20','coachreports');console.log(JSON.stringify(w.reqs));await c.close();}
await b.close();})();
