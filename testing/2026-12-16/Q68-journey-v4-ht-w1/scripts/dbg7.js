const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(6000);
await p.getByRole('button',{name:'Open classes and attendance'}).click();await p.waitForTimeout(2500);await p.getByRole('button',{name:/Attendance for Maths Grade 6|Open attendance for Maths Grade 6/}).first().click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Write feedback for this class'}).click();await p.waitForTimeout(2500);console.log(await L.body(p));await L.btns(p);
await b.close();})();
