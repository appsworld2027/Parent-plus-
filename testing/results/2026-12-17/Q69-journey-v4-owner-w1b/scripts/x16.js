const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q69-ownera@example.test');await L.ready(p);
await L.goTab(p,'Fees');await p.waitForTimeout(8000);
console.log((await L.body(p)).slice(0,2500));await L.btns(p);await L.shot(p,'x16','fees');
await b.close();})().catch(e=>console.log('ERR',e.message))
