const L=require('./lib');const {shot,body}=L;
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(3000);
console.log(await body(p));await shot(p,'setup','coach-state');await L.btns(p);console.log(w.errs,w.reqs,w.auth);await b.close();})();
