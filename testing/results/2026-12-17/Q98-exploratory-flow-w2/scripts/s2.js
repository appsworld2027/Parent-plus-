const L=require('./lib');const {shot,body}=L;
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(2000);
await p.getByRole('radio',{name:/^F/}).click();
await p.getByRole('checkbox',{name:/Maths/}).click();await p.waitForTimeout(500);
await p.getByLabel('Your name',{exact:true}).fill('QA Q98 Coach');
await p.getByLabel('Academy name').first().fill('QA Q98 Academy');
await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(9000);
console.log(await body(p));await shot(p,'setup','coach-after');await L.btns(p);console.log(w.errs,w.reqs);await b.close();})();
