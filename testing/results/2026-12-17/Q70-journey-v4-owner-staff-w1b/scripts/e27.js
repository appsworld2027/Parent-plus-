const L=require('./lib');
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url().split('/v1/')[1]||'';if(/fee|invoice|payment/i.test(u))console.log('NET',r.status(),u.slice(0,70))});
await L.signin(p,`qa-q70-admin@example.test`);await p.waitForTimeout(12000);await p.getByText('Fees',{exact:true}).last().click();
for(const t of [4000,10000,20000]){await p.waitForTimeout(t);const b0=await L.body(p);console.log('t',t,b0.includes('Rohan'),b0.slice(120,330));}
await L.shot(p,'e27','admin');await b.close();})();
