const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const seg=t=>t.slice(t.indexOf('Voided'),t.indexOf('Create monthly')).slice(0,500);
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('tab',{name:/Fees/}).waitFor({timeout:60000});await p.getByRole('tab',{name:/Fees/}).click();
await p.getByRole('button',{name:'Paid'}).waitFor({timeout:30000});await p.waitForTimeout(8000);
for(const f of ['All','Due','Paid','Voided']){await p.getByRole('button',{name:f,exact:true}).click();await p.waitForTimeout(2500);console.log(f,'=>',seg(await full(p)));}
await p.getByRole('button',{name:'Paid',exact:true}).click();await p.waitForTimeout(2000);
await p.getByRole('button',{name:/Open invoice for QA Q110 Child ownera/}).click();await p.waitForTimeout(4000);let t=await full(p);console.log('INVOICE',t.slice(0,1500));await L.btns(p);await L.shot(p,'Q110-6316','invoice');
const rb=p.getByRole('button',{name:/receipt/i});const n=await rb.count();console.log('receipt btns',n,await rb.evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.innerText)));
if(n){await rb.first().click();await p.waitForTimeout(3000);t=await full(p);console.log('RECEIPT',t.slice(0,1200));await L.shot(p,'Q110-6316','receipt');}
await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,300)));
