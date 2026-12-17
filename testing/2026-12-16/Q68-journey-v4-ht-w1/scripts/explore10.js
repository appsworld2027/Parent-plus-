const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await p.goto(L.BASE+'/');await p.getByRole('button',{name:/Sign up as a Parent/}).click().catch(async()=>{await p.getByText('Sign up as a Parent').click()});await p.waitForTimeout(2000);console.log(p.url(),await L.body(p));await L.btns(p);
await b.close();})();
