const L=require('./lib');
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(4000);
console.log('TODAY',(await full(p)).slice(0,2500));await L.btns(p);
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1500);
console.log('MENU',(await full(p)).slice(0,1500));await L.btns(p);
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));
