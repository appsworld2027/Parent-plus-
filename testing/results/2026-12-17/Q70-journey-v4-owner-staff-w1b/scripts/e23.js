const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{if(r.url().includes('/rpc/')&&r.request().method()==='POST'&&r.status()>=400)console.log('RPCERR',r.url().split('/rpc/')[1],r.status())});
await L.signin(p,'qa-q70-admin@example.test');await p.waitForTimeout(12000);await p.getByText('Fees',{exact:true}).last().click();await p.waitForTimeout(8000);
console.log((await L.body(p)).slice(0,1400));await L.btns(p);await L.shot(p,'e23','adminfees');
await b.close();})();
