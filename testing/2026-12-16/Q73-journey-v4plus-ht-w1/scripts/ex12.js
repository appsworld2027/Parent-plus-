const L=require('./lib');
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(4000);
await p.getByRole('button',{name:'A little look at your coaching world'}).click();await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Explore possibilities'}).click();await p.waitForTimeout(2500);
await p.getByRole('button',{name:/Explore a simple scenario/}).click();await p.waitForTimeout(2500);
let t=await full(p);console.log(t.slice(0,3500));await L.btns(p);await L.shot(p,'Q73-ex','sim');console.log(JSON.stringify(w.reqs));
await b.close();})().catch(e=>console.error(e.message));
