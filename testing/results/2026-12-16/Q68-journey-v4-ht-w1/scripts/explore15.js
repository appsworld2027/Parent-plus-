const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(2000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Batches',exact:true}).click();await p.waitForTimeout(2000);console.log('BATCHES',await L.body(p));await L.btns(p);await L.shot(p,'explore','batches');
await p.goBack().catch(()=>{});
await b.close();})();
