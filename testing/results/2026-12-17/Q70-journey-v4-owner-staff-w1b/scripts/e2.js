const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');await L.onboard(p,'Meera Q70','Q70 Sunrise Academy');console.log(await L.body(p));await L.shot(p,'e2','after-onb');await L.btns(p);console.log(w);
await b.close();})();
