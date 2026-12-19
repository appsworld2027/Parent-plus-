const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(1500);
let d=await L.dump(p);console.log(d.text.slice(60,1200));console.log(d.ctl.join('\n'));
const o=await L.audit(p,'coach-add-class');console.log(L.sum(o),o.smallList,o.ariaCheckedMissing);
await b.close()})()
