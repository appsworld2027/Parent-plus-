const L=require('./lib');
(async()=>{const b=await L.launch();let ca=await L.ctx(b);let q=await ca.newPage();
q.on('response',async r=>{if(/announce/i.test(r.url()))console.log(r.status(),r.url().split('supabase.co')[1].slice(0,120),(await r.text().catch(()=>'')).slice(0,200))});
await L.parentIn(q,'qa-q68-parenta@example.test');await q.waitForTimeout(6000);
await q.getByRole('button',{name:'Refresh family records'}).click().catch(()=>{});await q.waitForTimeout(6000);
const t=await L.body(q);console.log('has',/From your coach/.test(t),/notebook/.test(t));await L.shot(q,'Q68-J4-12','parent-after-refresh');
await b.close();})();
