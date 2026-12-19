const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(3000);await L.goTab(p,'Students');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Batches',exact:true}).click();await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Edit Science Grade 8'}).click();await p.waitForTimeout(2000);console.log(await L.body(p));await L.btns(p);
await b.close();})();
