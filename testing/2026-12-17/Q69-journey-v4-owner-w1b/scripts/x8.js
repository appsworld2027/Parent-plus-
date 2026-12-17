const L=require('./lib');
(async()=>{const b=await L.launch();
for(const who of ['ownera','coacha']){const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q69-${who}@example.test`);await L.ready(p);await p.waitForTimeout(6000);
console.log('=====',who,'TODAY');console.log((await L.body(p)).slice(0,2600));
await L.shot(p,'x8',who+'-today');
await p.getByRole('button',{name:'Open classes and attendance'}).click();await p.waitForTimeout(5000);
console.log('=====',who,'ATT');console.log((await L.body(p)).slice(0,1800));await L.btns(p);await L.shot(p,'x8',who+'-att');await c.close();}
await b.close();})().catch(e=>console.log('ERR',e.message))
