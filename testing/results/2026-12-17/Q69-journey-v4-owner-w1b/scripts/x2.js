const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q69-ownera@example.test');await p.waitForTimeout(3000);
await L.menu(p,/Staff and roles/);await p.waitForTimeout(5000);
console.log((await L.body(p)).slice(250,1800));console.log(JSON.stringify(w));
await L.shot(p,'x2','staff');
await p.getByRole('button',{name:'Try again'}).first().click();await p.waitForTimeout(4000);console.log('AFTER RETRY',(await L.body(p)).slice(500,1200));console.log(JSON.stringify(w));
await b.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
