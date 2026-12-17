const L=require('./lib');(async()=>{
for(const [w,h] of [[1024,768],[1500,900]]){const {b,p}=await L.ctx(w,h);await L.login(p,'qa-q93-coach@example.test',8000);
for(const t of ['Today','Schedule','Post','Students','Fees']){await p.getByRole('tab',{name:t}).click();await p.waitForTimeout(4000);const o=await L.audit(p,'NF01-'+w+'-'+t.toLowerCase());console.log(L.sum(o).replace(/ url=\/ /,' '));}
for(const it of ['Families','Reports','Batches','Profile','Staff and roles','Settings and account','Trials','Updates']){await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(600);await p.getByRole('button',{name:it,exact:true}).click();await p.waitForTimeout(3500);const o=await L.audit(p,'NF01-'+w+'-menu-'+it.toLowerCase().replace(/[^a-z]+/g,'-'));console.log(L.sum(o).replace(/ url=\/ /,' '));}
await b.close()}})()
