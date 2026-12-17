const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(2000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Scan student list'}).click();await p.waitForTimeout(2000);console.log('SCAN',await L.body(p));await L.btns(p);
await p.getByRole('tab',{name:/Schedule/}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Repeating schedule'}).click();await p.waitForTimeout(2000);console.log('REPEAT',await L.body(p));await L.btns(p);
await b.close();})();
