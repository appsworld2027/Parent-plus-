const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(3000);
for(const seq of [['Students','Fees','Schedule'],['Post','Students'],['Post','Today'],['Students']]){
 console.log('--- seq',seq.join('>'));
 for(const t of seq){await p.getByRole('tab',{name:new RegExp(t)}).click();await p.waitForTimeout(2500);
  const b1=await L.body(p);console.log(t,'=>',b1.slice(0,220).replace(/Coach Plus.*?☰/,''),'| alerts:',await L.alerts(p));}
}
await L.shot(p,'dbg','end');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
