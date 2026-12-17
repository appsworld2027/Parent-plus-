const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-coach2@example.test');for(const t of [3000,10000,15000]){await p.waitForTimeout(t);console.log(t,(await L.body(p)).slice(0,700));}await L.shot(p,'e17','removed');await L.btns(p);console.log(JSON.stringify(w));await b.close();})();
