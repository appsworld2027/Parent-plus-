const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Open attendance for Drawing batch on Thu, 17 Dec'}).click();await p.waitForTimeout(4000);
let d=await L.dump(p);console.log(d.text.slice(60,1500));console.log(d.ctl.filter(x=>!/tab\|/.test(x)).join('\n'));
const o2=await L.audit(p,'coach-attendance');console.log(L.sum(o2),o2.smallList,o2.ariaCheckedMissing);console.log('mouseOnly',await L.mouseOnly(p));
await b.close()})()
