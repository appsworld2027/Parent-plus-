const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');
await p.getByLabel('Your name',{exact:true}).fill('Q73 Coach');await p.getByLabel('Academy name').first().fill('QA-Q73 Fictional Academy');
await p.getByRole('button',{name:'Create my workspace'}).click();await p.getByRole('tab',{name:/Today/}).waitFor({timeout:25000});await p.waitForTimeout(4000);
console.log(await L.body(p));await L.btns(p);console.log(JSON.stringify(w));
await L.shot(p,'Q73-setup','today');await b.close();})().catch(e=>{console.error(e.message)});
