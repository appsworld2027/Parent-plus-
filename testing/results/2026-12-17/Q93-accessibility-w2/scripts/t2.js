const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(1500);
const d=await L.dump(p);console.log(d.text);console.log(d.ctl.join('\n'));const o=await L.audit(p,'coach-menu');console.log(L.sum(o));
await b.close()})()
