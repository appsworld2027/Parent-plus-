const L=require('./lib');
(async()=>{const b=await L.launch();
{const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(9000);
const t0=Date.now();await p.getByRole('tab',{name:/Fees/}).waitFor({timeout:60000});console.log('fees tab after ms',Date.now()-t0);await p.getByRole('tab',{name:/Fees/}).click();await p.waitForTimeout(6000);
await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(3000);await p.getByRole('button',{name:'Dec',exact:true}).click();await p.waitForTimeout(3000);
console.log('DEC',(await L.body(p)).slice(0,700));
await p.getByRole('button',{name:'Create these invoices'}).click();await p.waitForTimeout(2000);await p.getByRole('button',{name:'Confirm fee save'}).click();await p.waitForTimeout(9000);console.log('AFTER',await L.alerts(p),(await L.body(p)).slice(0,900));await L.shot(p,'e21','owner-invoiced');console.log(JSON.stringify(w.reqs));await c.close();}
await b.close();})();
