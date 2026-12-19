const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const t0=Date.now();await p.goto(L.BASE+'/c/fractions-club');
for(const ms of [1500,5000,10000]){await p.waitForTimeout(ms);console.log('@'+ms,(await L.body(p)).slice(0,900));}
await L.shot(p,'Q123-RT-6308','guest-page');console.log(JSON.stringify(w.net.filter(x=>/ [45]\d\d$|rpc/.test(x))));
await b.close()})();
