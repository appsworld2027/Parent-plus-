const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{if(r.url().includes('/rpc/')&&r.request().method()==='POST')console.log('RPC',r.url().split('/rpc/')[1],r.status())});
await L.signin(p,'qa-q70-admin@example.test');await p.waitForTimeout(15000);console.log((await L.body(p)).slice(0,600));console.log(await p.getByRole('tab').allInnerTexts());await L.shot(p,'e24','admin');
await b.close();})();
