const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(6000);
let d=await L.dump(p);console.log(d.ctl.filter(x=>/Attend|Edit|Cancel|class/i.test(x)).join('\n'));
const o=await L.audit(p,'coach-schedule-withclass');console.log(L.sum(o),o.smallList);
await p.getByRole('button',{name:/^Attendance for Drawing batch/}).click();await p.waitForTimeout(2500);
d=await L.dump(p);console.log(d.text.slice(60,1300));console.log(d.ctl.filter(x=>!/tab\|/.test(x)).join('\n'));
const o2=await L.audit(p,'coach-attendance');console.log(L.sum(o2),o2.smallList,o2.ariaCheckedMissing);
await b.close()})()
