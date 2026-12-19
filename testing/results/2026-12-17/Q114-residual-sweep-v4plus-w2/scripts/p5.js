const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.parentIn(p,'qa-q114-parent@example.test');await p.waitForTimeout(2000);
console.log('HOME reload:',(await L.body(p)).slice(0,500));
await p.getByText('Explore',{exact:true}).last().click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Connect a coach'}).click();await p.waitForTimeout(1500);
console.log('CONNECT:',(await L.body(p)).slice(0,1500));await L.btns(p);await L.shot(p,'PAR','connect');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
