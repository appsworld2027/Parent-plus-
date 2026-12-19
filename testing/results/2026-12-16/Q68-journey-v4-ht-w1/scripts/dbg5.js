const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Open classes and attendance'}).click();await p.waitForTimeout(2000);await p.getByRole('button',{name:/Attendance for Maths Grade 6|Open attendance for Maths Grade 6/}).first().click();await p.waitForTimeout(3000);
await p.getByRole('radio',{name:'Kabir QA: excused',exact:true}).click();await p.waitForTimeout(1500);
const t=await L.body(p);console.log(t.slice(t.indexOf('Mark all'),t.indexOf('Mark all')+900));await L.btns(p);await L.shot(p,'dbg','correct');
await b.close();})();
