const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const q=await c.newPage();await L.parentIn(q,'qa-q98-parenta@example.test');await q.waitForTimeout(3000);
console.log('PARENT A HOME:',await body(q));await shot(q,'e1','parentA-home');await L.btns(q);
const cc=await L.ctx(b);const p=await cc.newPage();await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);
await p.getByRole('button',{name:'Open attendance for Maths batch at 10:00'}).click();await p.waitForTimeout(2500);
console.log('COACH ATT:',await body(p));await L.btns(p);await shot(p,'e1','coach-att');
await b.close();})();
