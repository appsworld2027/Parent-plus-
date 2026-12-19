const L=require('./lib');
(async()=>{for(let run=1;run<=2;run++){const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(3000);
await p.getByRole('tab',{name:/Post/}).click();await p.waitForTimeout(1200);
console.log('run',run,'post:',(await L.body(p)).slice(100,260));
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(2000);console.log(' students ->',(await L.body(p)).slice(0,140));
await p.waitForTimeout(15000);await p.getByRole('tab',{name:/Fees/}).click();await p.waitForTimeout(2000);console.log(' 15s later fees ->',(await L.body(p)).slice(0,140));
await L.shot(p,'DEF-nav-lock-run'+run,'x');await b.close();}})().catch(e=>{console.error(e.message)});
