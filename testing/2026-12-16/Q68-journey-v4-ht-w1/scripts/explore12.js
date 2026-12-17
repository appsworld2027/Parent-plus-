const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await p.goto(L.BASE+'/parent');await p.waitForTimeout(2500);console.log(p.url(),await L.body(p));
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q68-parenta@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);
await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(5000);console.log('POST',await L.body(p));
await p.getByLabel('Your parent name').fill('QA Q68 Parent A');await p.getByLabel('Family name').fill('QA-Q68 Family A');
await p.getByRole('button',{name:'Create my family workspace'}).click();await p.waitForTimeout(4000);console.log('FAM',await L.body(p));await L.btns(p);
await b.close();})();
