const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(4000);
await p.getByRole('button',{name:/Open attendance for Maths Grade 6 at 06:30/}).first().click();await p.waitForTimeout(10000);console.log('ATT',(await L.body(p)).slice(300,1500));await L.btns(p);await L.shot(p,'e14','att');console.log(JSON.stringify(w));
await b.close();})();
