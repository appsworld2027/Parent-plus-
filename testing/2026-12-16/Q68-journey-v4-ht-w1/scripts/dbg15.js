const L=require('./lib');
(async()=>{const b=await L.launch();let ca=await L.ctx(b);let q=await ca.newPage();await L.parentIn(q,'qa-q68-parenta@example.test');await q.waitForTimeout(4000);
let t=await L.body(q);console.log(t.slice(0,1200));await L.shot(q,'Q68-J4-10','parent-after');
let cc=await L.ctx(b);let p=await cc.newPage();await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);t=await L.body(p);console.log('COACH',t.slice(t.indexOf('Needs you'),t.indexOf('Needs you')+300));
await b.close();})();
