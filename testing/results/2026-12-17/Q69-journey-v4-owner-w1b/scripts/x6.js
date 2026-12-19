const L=require('./lib');
(async()=>{const b=await L.launch();
for(const who of ['coacha','admina']){const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q69-${who}@example.test`);await p.waitForTimeout(15000);
console.log('=====',who);console.log((await L.body(p)).slice(0,1200));await L.btns(p);await L.shot(p,'x6',who);
await p.getByRole('button',{name:'Menu'}).first().click().catch(()=>{});await p.waitForTimeout(2000);console.log('MENU',(await L.body(p)).slice(0,1400));await c.close();}
await b.close();})()
