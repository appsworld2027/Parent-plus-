const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
const tabs=['Today','Schedule','Post','Students','Fees'];
for(const t of tabs){await p.getByRole('tab',{name:t}).click();await p.waitForTimeout(2500);const o=await L.audit(p,'coach-'+t.toLowerCase());console.log(L.sum(o));}
await b.close()})()
