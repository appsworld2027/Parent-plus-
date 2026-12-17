const L=require('./lib');
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'For Meera'}).click();await p.getByLabel('Feedback draft').fill('Meera drew a steady circle today and was very patient with the shading.');await p.getByRole('button',{name:'Area: line control'}).click();await p.getByRole('button',{name:'Prepare from my note'}).click();await p.waitForTimeout(1200);
await p.getByRole('button',{name:/Review before sharing/}).click();await p.waitForTimeout(4000);
let t=await full(p);console.log(t.slice(t.lastIndexOf('DRAFT')-200));console.log(JSON.stringify(w.rpc.slice(-6)));await L.btns(p);await L.shot(p,'Q73-ex','saved');
await b.close();})().catch(e=>console.error(e.message));
