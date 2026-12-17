const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url();if((u.includes('/rpc/')||u.includes('/rest/v1/'))&&r.status()>=400)console.log('ERR',r.status(),u.split('/v1/')[1].slice(0,60))});
await L.signin(p,`qa-q70-owner@example.test`);await p.waitForTimeout(10000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(8000);
await p.getByRole('button',{name:'View profile for Aarav Q70'}).click();await p.waitForTimeout(5000);console.log((await L.body(p)).slice(0,1500));await L.btns(p);await L.shot(p,'e29','profile');
await b.close();})();
