const L=require('./lib2');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.parentIn(p,'qa-q74-parenta@example.test');
await p.getByRole('button',{name:/Refresh/}).first().waitFor({timeout:90000});await p.waitForTimeout(8000);
let t=await L.body(p);console.log('HOME',t.slice(0,2500));await L.shot(p,'Q74-J4','parent-home-after-share');
console.log(JSON.stringify(w));await L.btns(p);await b.close();})().catch(e=>{console.error(e.message)});
