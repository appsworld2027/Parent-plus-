const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coachsu@example.test');await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1500);await p.getByRole('button',{name:'Settings and account'}).click();await p.waitForTimeout(2000);
console.log(await L.body(p));await L.btns(p);await b.close();})();
