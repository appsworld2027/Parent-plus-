const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(1500);
await p.getByLabel('Class batch').selectOption({label:'Drawing batch'});
await p.getByLabel('Start date (YYYY-MM-DD)').fill('2026-12-17');await p.getByLabel('Start time (HH:MM, 24 hour)').fill('10:00');await p.getByLabel('End time (HH:MM, 24 hour)').fill('11:00');await p.getByLabel('Class room or location').fill('Studio A');
await p.getByRole('button',{name:'More class settings'}).click();await p.waitForTimeout(800);
let d=await L.dump(p);console.log(d.text.slice(300,1500));console.log(d.ctl.filter(x=>!/tab\|/.test(x)).join('\n'));
const o=await L.audit(p,'coach-add-class-more');console.log(L.sum(o),o.ariaCheckedMissing);await p.getByRole('button',{name:'Save class'}).click();await p.waitForTimeout(3500);d=await L.dump(p);console.log(d.text.slice(0,600));
await b.close()})()
