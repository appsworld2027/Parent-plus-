const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(2000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1500);await p.getByRole('button',{name:'Create a new batch'}).click();await p.waitForTimeout(2000);console.log('NEWBATCH',await L.body(p));await L.btns(p);
await b.close();})();
