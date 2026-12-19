const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(8000);
await L.goTab(p,'Post');await p.waitForTimeout(3000);await p.getByRole('button',{name:'Open recorded observation'}).first().click();await p.waitForTimeout(2500);console.log(await L.body(p));await L.btns(p);
await p.getByRole('button',{name:/Review and share/}).first().click();await p.waitForTimeout(3000);console.log('SHARE',await L.body(p));await L.btns(p);await L.shot(p,'dbg','share');
await b.close();})();
