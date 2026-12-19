const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q69-ownera@example.test');await p.waitForTimeout(4000);
await L.goTab(p,'Students');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1500);
console.log('ADD:',(await L.body(p)).slice(100,1500));await L.btns(p);await L.shot(p,'x3','add');
await p.goBack().catch(()=>{});
await b.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
