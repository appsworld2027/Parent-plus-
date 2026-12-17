const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(3000);
for(const a of [['Maths Grade 6','2026-12-17','06:30','07:30'],['Drawing Evening','2026-12-17','20:00','21:00'],['Maths Grade 6','2026-12-18','16:00','17:00'],['Maths Grade 6','2026-12-16','16:00','17:00']])console.log(a.join(' '),'=>',await L.addClass(p,...a));
await L.shot(p,'e7','sched');console.log(w);
await b.close();})();
