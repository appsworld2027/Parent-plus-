const L=require('./lib');
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Open draft observation'}).first().click();await p.waitForTimeout(3000);
let t=await full(p);console.log(t.slice(0,2500));await L.btns(p);await L.shot(p,'Q73-ex','opendraft');
await b.close();})().catch(e=>console.error(e.message));
