const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
console.log('start');await L.parentIn(p,'qa-q110-parenta@example.test');await p.getByText(/December 2026/).first().waitFor({timeout:40000});await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Pay ₹600 by UPI'}).click();await p.getByRole('button',{name:'I have paid'}).waitFor({timeout:30000});
console.log('panel open');const ta=await full(p);console.log(ta.slice(ta.indexOf('Fees | December'),ta.indexOf('Fees | December')+450));await L.shot(p,'Q110-6315','pay-panel');
await p.getByRole('button',{name:'I have paid'}).click();await p.waitForTimeout(4000);const tb=await full(p);console.log('AFTER I HAVE PAID',tb.slice(tb.indexOf('Fees | December'),tb.indexOf('Fees | December')+420));await L.shot(p,'Q110-6315','after-i-have-paid');
await b.close();})().catch(e=>console.log(e.message.slice(0,200)));
