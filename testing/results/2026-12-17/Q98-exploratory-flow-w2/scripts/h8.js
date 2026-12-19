const L=require('./lib');const {row,shot,body,alerts}=L;const base={persona:'Parent -> Coach',phase:'Money',surface:'V4+',plan_ref:'Cross-role: fees (claim paid)'};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const q=await c.newPage();await L.parentIn(q,'qa-q98-parenta@example.test');await L.ready(q,'Pay ₹1,500 by UPI',90000);await L.settle(q);
await q.getByRole('button',{name:/Pay ₹1,500 by UPI/}).click();await q.waitForTimeout(4000);const t=await body(q);const k=t.indexOf('December 2026');console.log(t.slice(k,k+800));await L.btns(q);await shot(q,'h8','pay-open');
await b.close();})();
