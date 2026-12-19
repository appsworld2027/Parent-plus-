const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',4000);
console.log(await L.txt(p,2500));await L.shot(p,'today-hi-390',true);
for(const t of ['Schedule','Post','Students','Fees']){await p.getByRole('tab',{name:t}).click().catch(()=>{});await p.waitForTimeout(2000);console.log('=== '+t);console.log((await L.txt(p,700)).replace(/\n/g,' | '));}
await b.close()})()
