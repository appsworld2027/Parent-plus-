const L=require('./lib');
(async()=>{const b=await L.launch();
for(const e of ['admin','coach']){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q70-${e}@example.test`);await p.waitForTimeout(3000);console.log(e,await L.body(p));await L.btns(p);await L.shot(p,'e11',e);console.log(JSON.stringify(w));await c.close();}
await b.close();})();
