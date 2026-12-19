const L=require('./lib');
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{if(r.url().includes('/rest/v1/')||r.url().includes('/rpc/')){const u=r.url().split('/v1/')[1].slice(0,60);if(/fee|invoice|payment/i.test(u))console.log('NET',r.status(),u)}});
await L.signin(p,`qa-q70-owner@example.test`);await p.waitForTimeout(12000);await p.getByText('Fees',{exact:true}).last().click();await p.waitForTimeout(6000);console.log('A',(await L.body(p)).includes('Rohan'));
await p.getByRole('button',{name:'Refresh fees'}).click();
for(const t of [3000,8000,15000]){await p.waitForTimeout(t);console.log('after refresh',t,(await L.body(p)).includes('Rohan'),(await L.body(p)).slice(120,260));}
await L.shot(p,'e26','refresh');
await b.close();})();
