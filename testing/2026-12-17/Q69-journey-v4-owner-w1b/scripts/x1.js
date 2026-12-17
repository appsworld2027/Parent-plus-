const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q69-ownera@example.test');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1500);
console.log(await L.body(p));await L.btns(p);await L.shot(p,'x1','menu');
await b.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
