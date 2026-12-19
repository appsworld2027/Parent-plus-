const L=require('./lib');const {row,shot,body,alerts}=L;const base={plan_ref:'Cross-role: attendance (JOURNEY J-HT-3 + J-PA-*)',persona:'Coach -> Parent',phase:'Daily operations',surface:'V4+'};
(async()=>{const b=await L.launch();
for(const [id,who,child,exp,rx,bad] of [['Q98-ATT-02','parenta','Aarav Q98','Parent A taps Refresh attendance and sees ONLY Aarav marked Present for Thu 17 Dec 10:00 in plain words within 10 s; no other child names.',/present/i,/Meera|Kabir/],['Q98-ATT-03','parentb','Meera Q98','Parent B sees Meera as Absent for 17 Dec within 10 s and no other child names.',/absent/i,/Aarav|Kabir/]]){
const c=await L.ctx(b);const q=await c.newPage();const w=L.watch(q);await L.parentIn(q,`qa-q98-${who}@example.test`);
await row(base,id,exp,'Parent Home > Refresh attendance (wait up to 12 s)',async()=>{
 const t0=Date.now();await q.getByRole('button',{name:'Refresh attendance'}).click();let t='';let seg='';
 for(let i=0;i<12;i++){await q.waitForTimeout(1000);t=await body(q);seg=t.slice(t.indexOf('Class attendance'),t.indexOf('Class attendance')+420);if(/present|absent|late|held|not recorded/i.test(seg.replace('Class attendance','')))break;}
 return {ok:rx.test(seg)&&!bad.test(t),actual:`after ${Date.now()-t0}ms: ${seg} reqs=${JSON.stringify(w.reqs)}`,evidence:await shot(q,id,'parent')};});
await c.close();}
await b.close();})();
