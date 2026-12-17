const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.parentIn(p,'qa-q114-parent@example.test');await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Add my first child'}).click();await p.waitForTimeout(1500);
console.log('ADD CHILD:',(await L.body(p)).slice(0,900));await L.btns(p);await L.shot(p,'PAR','addchild');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
