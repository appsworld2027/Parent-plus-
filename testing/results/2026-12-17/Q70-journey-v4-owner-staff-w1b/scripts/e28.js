const L=require('./lib');
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url();if(u.includes('/rpc/')&&r.status()>=400)console.log('RPCERR',r.status(),u.split('/rpc/')[1])});
await L.signin(p,`qa-q70-admin@example.test`);await p.waitForTimeout(12000);await p.getByText('Fees',{exact:true}).last().click();await p.waitForTimeout(6000);
await p.getByText('Rohan Q70',{exact:true}).first().click();await p.waitForTimeout(4000);console.log((await L.body(p)).slice(0,1500));await L.btns(p);await L.shot(p,'e28','invoice');
await b.close();})();
