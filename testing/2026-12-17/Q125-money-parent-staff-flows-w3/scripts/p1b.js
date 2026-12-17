const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
await L.signin(p,'qa-q125-parent@example.test',true);await p.waitForTimeout(7000);
console.log('HOME',(await L.body(p)).match(/Today’s class.{0,300}/)?.[0]);
for(const t of ['Week','Together','Explore']){await L.ptab(p,t);console.log(t.toUpperCase(),await L.body(p));await L.shot(p,'p1b','tab-'+t);}
console.log(w.net.filter(x=>/ [45]\d\d$/.test(x)),w.errs);await b.close()})();
