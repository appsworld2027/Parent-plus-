const L=require('./lib');
(async()=>{console.log('launch');const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
console.log('goto');await p.goto(L.BASE+'/',{timeout:30000});await p.waitForTimeout(4000);
console.log(await L.body(p));console.log(JSON.stringify(w));await L.shot(p,'Q74-setup','landing');await b.close();})().catch(e=>{console.error('ERR',e.message)});
