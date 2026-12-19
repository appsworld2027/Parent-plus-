const L=require('./lib');const {shot,body,goTab}=L;
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);
await goTab(p,'Students');
console.log(await body(p));
await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(2000);console.log('=== add');console.log(await body(p));await L.btns(p);await shot(p,'setup','addstudent');
await goTab(p,'Schedule');await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(2000);console.log('=== addclass');console.log(await body(p));await L.btns(p);await shot(p,'setup','addclass');
console.log(w.errs,w.reqs);await b.close();})();
