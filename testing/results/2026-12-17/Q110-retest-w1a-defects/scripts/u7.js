const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.parentIn(p,'qa-q110-parenta@example.test');await p.getByText(/December 2026/).first().waitFor({timeout:40000});await p.waitForTimeout(1500);
const t0=await full(p);const fees=t0.slice(t0.indexOf('Fees | December'),t0.indexOf('Fees | December')+140);
const e0=await L.shot(p,'Q110-6317','parent-fees-block');
L.R('QA-DEF-6317',/₹1,000/.test(fees)&&/₹400/.test(fees)?'FIXED ON THIS BUILD':'STILL FAILS',`invoice ₹1,000, coach recorded ₹400 cash; parent Home > child > Fees shows: "${fees}" (only the remaining ₹600; neither the billed total nor the part payment is visible on the block)`,e0);
await p.getByRole('button',{name:'Pay ₹600 by UPI'}).click();await p.waitForTimeout(3000);
const ta=await full(p);console.log('AFTER PAY',ta.slice(ta.indexOf('Fees | December'),ta.indexOf('Fees | December')+500));await L.shot(p,'Q110-6315','after-pay-tap');
await b.close();})();
