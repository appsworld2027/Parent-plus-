const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await p.goto(L.BASE+'/parent');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q68-parenta@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);
await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Add my first child'}).click();await p.waitForTimeout(1500);console.log(await L.body(p));await L.btns(p);
await p.getByLabel('Child name').fill('Aarav QA');await p.getByRole('button',{name:'Save child'}).click();await p.waitForTimeout(3500);console.log('CHILD',await L.body(p));await L.btns(p);
await b.close();})();
