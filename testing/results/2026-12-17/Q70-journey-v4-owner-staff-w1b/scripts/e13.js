const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(3000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(7000);console.log('STU',(await L.body(p)).slice(0,900));await L.btns(p);await L.shot(p,'e13','students');
// try create batch via menu
await L.menu(p,'Batches');console.log('BATCHES',(await L.body(p)).slice(0,800));await L.btns(p);await L.shot(p,'e13','batches');console.log(JSON.stringify(w));
await b.close();})();
