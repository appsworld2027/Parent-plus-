const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,200))});
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(4000);
console.log('T',(await L.body(p)).slice(0,300));await L.shot(p,'Q73-ex','local-today');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
