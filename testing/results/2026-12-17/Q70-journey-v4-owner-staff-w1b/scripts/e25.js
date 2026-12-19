const L=require('./lib');
(async()=>{const b=await L.launch();
for(const e of ['owner','admin']){const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{if(r.url().includes('/rpc/')&&/fee|invoice/i.test(r.url()))console.log(e,'RPC',r.url().split('/rpc/')[1],r.status())});
await L.signin(p,`qa-q70-${e}@example.test`);await p.waitForTimeout(12000);await p.getByText('Fees',{exact:true}).last().click();
for(const t of [5000,15000]){await p.waitForTimeout(t);console.log(e,t,(await L.body(p)).slice(100,800));}
await p.getByRole('button',{name:'Refresh fees'}).click();await p.waitForTimeout(8000);console.log(e,'REFRESHED',(await L.body(p)).slice(100,900));await L.shot(p,'e25',e);await c.close();}
await b.close();})();
