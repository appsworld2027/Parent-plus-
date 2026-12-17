const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
p.on('response',async r=>{if(r.url().includes('/rpc/')&&r.request().method()==='POST')console.log('RPC',r.url().split('/rpc/')[1],r.status())});
await L.signin(p,'qa-q70-owner@example.test');await p.getByRole('tab',{name:/Fees/}).waitFor({timeout:60000});await p.getByRole('tab',{name:/Fees/}).click();await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(2000);await p.getByRole('button',{name:'Dec',exact:true}).click();await p.waitForTimeout(6000);
await p.getByRole('button',{name:'Create these invoices'}).click();await p.waitForTimeout(2500);await L.shot(p,'e22','confirm');
await p.getByRole('button',{name:'Confirm fee save'}).click();console.log('clicked');await p.waitForTimeout(12000);console.log(await L.alerts(p),(await L.body(p)).slice(0,500));await L.shot(p,'e22','after');
await b.close();})();
