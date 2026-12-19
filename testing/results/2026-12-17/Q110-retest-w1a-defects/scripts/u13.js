const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('tab',{name:/Fees/}).waitFor({timeout:60000});await p.getByRole('tab',{name:/Fees/}).click();
await p.getByRole('button',{name:'Paid'}).waitFor({timeout:30000});await p.waitForTimeout(8000);
await p.getByRole('button',{name:'Paid'}).click();await p.waitForTimeout(6000);let t=await full(p);console.log(t.slice(0,900));await L.btns(p);
const vb=p.getByRole('button',{name:/receipt/i});console.log('receipt btns',await vb.count(),await vb.evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.innerText)));
await L.shot(p,'Q110-6316','fees-paid');await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,300)));
