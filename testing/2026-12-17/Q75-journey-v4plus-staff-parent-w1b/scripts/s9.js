const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q75-coach@example.test');await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click();await p.waitForTimeout(4000);
let t=await L.body(p);console.log(t.slice(t.indexOf("Today’s classes")));
console.log(JSON.stringify(w));
await b.close();})().catch(e=>console.error(e.message));
