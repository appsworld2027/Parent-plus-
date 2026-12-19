const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);
await L.goTab(p,'Fees');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(4000);console.log(await L.body(p));await L.btns(p);await L.shot(p,'dbg','invoices');
await b.close();})();
