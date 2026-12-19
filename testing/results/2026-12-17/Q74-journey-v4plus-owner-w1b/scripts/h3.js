const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.click(p,'Schedule a class',6000);
await p.getByRole('combobox',{name:'Class batch'}).selectOption({label:'Skating Beginners 6 PM'});
await p.getByLabel(/Start date/).fill('2026-12-18');await p.getByLabel(/Start time/).fill('18:00');await p.getByLabel(/End time/).fill('19:00');
await p.getByLabel(/Class room/).fill('QA Rink 1');
await p.getByRole('button',{name:'More class settings'}).click();await p.waitForTimeout(800);await p.getByLabel(/End date/).fill('2027-01-31');
await p.getByRole('button',{name:'Save class'}).click();await p.waitForTimeout(8000);
await L.dumpAll(p,'AFTERSAVE');await L.shot(p,'Q74-J5','sched-saved');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
