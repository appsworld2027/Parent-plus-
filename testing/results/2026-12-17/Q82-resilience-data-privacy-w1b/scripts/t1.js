const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.newCoach(p,'qa-q82-coach@example.test','Q82 Coach','Q82 Academy').catch(e=>console.log('ERR',e.message.slice(0,200)));
console.log(await L.body(p));await L.btns(p);await L.shot(p,'setup','coach-home');
let c2=await L.ctx(b);let q=await c2.newPage();await q.goto(L.BASE+'/');await q.getByText('Sign up as a Parent').click();await q.waitForTimeout(1500);console.log('PSIGN',await L.body(q));await L.btns(q);
await b.close();})();
