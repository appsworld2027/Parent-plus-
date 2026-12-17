const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(6000);
await p.getByRole('button',{name:'Refresh Parent requests'}).first().click();await p.waitForTimeout(4000);let t=await L.body(p);console.log(t.slice(t.indexOf('Parent connections'),t.indexOf('Parent connections')+700));await L.btns(p);
await b.close();})();
