const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(2000);
let d=await L.dump(p);console.log(d.ctl.join('\n'));
await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1500);
d=await L.dump(p);console.log(d.text.slice(60,900));console.log(d.ctl.join('\n'));
const o=await L.audit(p,'coach-add-student');console.log(L.sum(o));console.log(o.smallList.join(';'),o.ariaCheckedMissing);
await b.close()})()
