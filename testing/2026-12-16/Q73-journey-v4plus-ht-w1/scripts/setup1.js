const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');
console.log(await L.body(p));await L.btns(p);console.log(JSON.stringify(w));
await L.shot(p,'Q73-setup','signin');await b.close();})().catch(e=>{console.error(e.message)});
