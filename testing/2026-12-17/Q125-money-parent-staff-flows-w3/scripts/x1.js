const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const t=Date.now();await L.signin(p,'qa-q125-owner@example.test');await p.waitForTimeout(8000);console.log('ms',Date.now()-t);
console.log(await L.body(p));console.log(JSON.stringify(await L.tabs(p)));await L.shot(p,'x1','owner-today');console.log(w.net.filter(x=>/ [45]\d\d$/.test(x)),w.errs,w.dialogs);await b.close()})();
